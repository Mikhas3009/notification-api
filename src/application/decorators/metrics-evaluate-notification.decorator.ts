import type { Metrics } from '../ports/metrics.port.js';
import type {
  EvaluateNotificationInput,
  EvaluateNotificationOutput,
} from '../dto/evaluate-notification.dto.js';
import type { UseCase } from '../use-cases/use-case.js';

export class MetricsEvaluateNotificationUseCase
  implements UseCase<EvaluateNotificationInput, EvaluateNotificationOutput>
{
  public constructor(
    private readonly inner: UseCase<EvaluateNotificationInput, EvaluateNotificationOutput>,
    private readonly metrics: Metrics,
  ) {}

  public async execute(input: EvaluateNotificationInput): Promise<EvaluateNotificationOutput> {
    const result = await this.inner.execute(input);

    this.metrics.increment('notification_evaluate_total', {
      decision: result.decision,
      reason: result.reason,
      notification_type: input.notificationType,
      channel: input.channel,
      region: input.region,
    });

    return result;
  }
}
