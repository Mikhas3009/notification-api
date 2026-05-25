import { PreferenceResolver } from '@domain/notification-preferences/services/preference-resolver.js';
import type {
  EvaluationStateQuery,
  EvaluationStateSnapshot,
  PreferenceStateReader,
} from '@application/ports/preference-state-reader.port.js';
import type { DefaultPreferencesRepository } from '@application/ports/default-preferences-repository.port.js';
import type { GlobalPoliciesRepository } from '@application/ports/global-policies-repository.port.js';
import type { UserPreferencesRepository } from '@application/ports/user-preferences-repository.port.js';
import type { UserQuietHoursRepository } from '@application/ports/user-quiet-hours-repository.port.js';

export class PostgresPreferenceStateReader implements PreferenceStateReader {
  public constructor(
    private readonly defaults: DefaultPreferencesRepository,
    private readonly overrides: UserPreferencesRepository,
    private readonly policies: GlobalPoliciesRepository,
    private readonly quietHours: UserQuietHoursRepository,
  ) {}

  public async load(query: EvaluationStateQuery): Promise<EvaluationStateSnapshot> {
    const [defaults, overrides, policy, quietHours] = await Promise.all([
      this.defaults.findAll(),
      this.overrides.findByUserId(query.userId),
      this.policies.find({
        notificationType: query.notificationType,
        channel: query.channel,
        region: query.region,
      }),
      this.quietHours.findByUserId(query.userId),
    ]);

    const resolved = PreferenceResolver.resolve(defaults, overrides);
    const preference = resolved.for(query.notificationType, query.channel);

    return {
      globalPolicy: policy,
      preference,
      quietHours: quietHours?.quietHours ?? null,
    };
  }
}
