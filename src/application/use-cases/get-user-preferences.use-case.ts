import { PreferenceResolver } from '@domain/notification-preferences/services/preference-resolver.js';
import type { DefaultPreferencesRepository } from '../ports/default-preferences-repository.port.js';
import type { UserPreferencesRepository } from '../ports/user-preferences-repository.port.js';
import type { UserQuietHoursRepository } from '../ports/user-quiet-hours-repository.port.js';
import type {
  GetUserPreferencesInput,
  GetUserPreferencesOutput,
} from '../dto/get-user-preferences.dto.js';
import type { UseCase } from './use-case.js';

export class GetUserPreferencesUseCase
  implements UseCase<GetUserPreferencesInput, GetUserPreferencesOutput>
{
  public constructor(
    private readonly defaults: DefaultPreferencesRepository,
    private readonly overrides: UserPreferencesRepository,
    private readonly quietHours: UserQuietHoursRepository,
  ) {}

  public async execute(input: GetUserPreferencesInput): Promise<GetUserPreferencesOutput> {
    const [defaults, overrides, quietHours] = await Promise.all([
      this.defaults.findAll(),
      this.overrides.findByUserId(input.userId),
      this.quietHours.findByUserId(input.userId),
    ]);

    const effective = PreferenceResolver.resolve(defaults, overrides);

    return {
      userId: input.userId,
      preferences: effective.list(),
      quietHours: quietHours?.quietHours ?? null,
    };
  }
}
