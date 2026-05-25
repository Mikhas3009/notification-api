import type { Logger } from '../ports/logger.port.js';
import type {
  EvaluateNotificationInput,
  EvaluateNotificationOutput,
} from '../dto/evaluate-notification.dto.js';
import type { UseCase } from '../use-cases/use-case.js';

export class LoggingEvaluateNotificationUseCase
  implements UseCase<EvaluateNotificationInput, EvaluateNotificationOutput>
{
  public constructor(
    private readonly inner: UseCase<EvaluateNotificationInput, EvaluateNotificationOutput>,
    private readonly logger: Logger,
  ) {}

  public async execute(input: EvaluateNotificationInput): Promise<EvaluateNotificationOutput> {
    const result = await this.inner.execute(input);

    this.logger.info(
      {
        userId: input.userId,
        notificationType: input.notificationType,
        channel: input.channel,
        region: input.region,
        decision: result.decision,
        reason: result.reason,
      },
      'notification.evaluate',
    );

    return result;
  }
}
