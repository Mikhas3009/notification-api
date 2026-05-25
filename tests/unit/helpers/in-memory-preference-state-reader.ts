import { PreferenceResolver } from '@domain/notification-preferences/services/preference-resolver.js';
import type {
  EvaluationStateQuery,
  EvaluationStateSnapshot,
  PreferenceStateReader,
} from '@application/ports/preference-state-reader.port.js';
import type {
  InMemoryDefaultPreferencesRepository,
  InMemoryGlobalPoliciesRepository,
  InMemoryUserPreferencesRepository,
  InMemoryUserQuietHoursRepository,
} from './in-memory-repositories.js';

export class InMemoryPreferenceStateReader implements PreferenceStateReader {
  public constructor(
    private readonly defaults: InMemoryDefaultPreferencesRepository,
    private readonly overrides: InMemoryUserPreferencesRepository,
    private readonly policies: InMemoryGlobalPoliciesRepository,
    private readonly quietHours: InMemoryUserQuietHoursRepository,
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
