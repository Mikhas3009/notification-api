import type { Logger } from '../ports/logger.port.js';
import type { UpdateUserPreferencesInput } from '../dto/update-user-preferences.dto.js';
import type { UseCase } from '../use-cases/use-case.js';

export class LoggingUpdateUserPreferencesUseCase
  implements UseCase<UpdateUserPreferencesInput, void>
{
  public constructor(
    private readonly inner: UseCase<UpdateUserPreferencesInput, void>,
    private readonly logger: Logger,
  ) {}

  public async execute(input: UpdateUserPreferencesInput): Promise<void> {
    await this.inner.execute(input);

    this.logger.info(
      {
        userId: input.userId,
        preferenceCount: input.preferences?.length ?? 0,
        quietHoursUpdated: input.quietHours !== undefined,
      },
      'preferences.update',
    );
  }
}
