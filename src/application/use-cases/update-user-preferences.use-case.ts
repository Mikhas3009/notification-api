import type { UserPreferenceOverride } from '@domain/notification-preferences/entities/user-preference-override.js';
import type { UserPreferencesRepository } from '../ports/user-preferences-repository.port.js';
import type { UserQuietHoursRepository } from '../ports/user-quiet-hours-repository.port.js';
import type { UpdateUserPreferencesInput } from '../dto/update-user-preferences.dto.js';
import type { UseCase } from './use-case.js';

export class UpdateUserPreferencesUseCase
  implements UseCase<UpdateUserPreferencesInput, void>
{
  public constructor(
    private readonly preferences: UserPreferencesRepository,
    private readonly quietHours: UserQuietHoursRepository,
  ) {}

  public async execute(input: UpdateUserPreferencesInput): Promise<void> {
    if (input.preferences && input.preferences.length > 0) {
      const overrides: UserPreferenceOverride[] = input.preferences.map((update) => ({
        userId: input.userId,
        notificationType: update.notificationType,
        channel: update.channel,
        enabled: update.enabled,
      }));
      await this.preferences.upsertMany(overrides);
    }

    if (input.quietHours) {
      await this.quietHours.upsert({
        userId: input.userId,
        quietHours: input.quietHours,
      });
    }
  }
}
