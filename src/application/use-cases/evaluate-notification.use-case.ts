import { NotificationEvaluator } from '@domain/notification-preferences/services/notification-evaluator.js';
import type {
  EvaluateNotificationInput,
  EvaluateNotificationOutput,
} from '../dto/evaluate-notification.dto.js';
import type { PreferenceStateReader } from '../ports/preference-state-reader.port.js';
import type { UseCase } from './use-case.js';

export class EvaluateNotificationUseCase
  implements UseCase<EvaluateNotificationInput, EvaluateNotificationOutput>
{
  public constructor(private readonly stateReader: PreferenceStateReader) {}

  public async execute(input: EvaluateNotificationInput): Promise<EvaluateNotificationOutput> {
    const snapshot = await this.stateReader.load({
      userId: input.userId,
      notificationType: input.notificationType,
      channel: input.channel,
      region: input.region,
    });

    const decision = NotificationEvaluator.evaluate(
      {
        notificationType: input.notificationType,
        channel: input.channel,
        region: input.region,
        datetime: input.datetime,
      },
      snapshot,
    );

    return decision;
  }
}
