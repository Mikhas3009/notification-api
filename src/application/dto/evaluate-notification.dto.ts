import type { Decision } from '@domain/notification-preferences/types/evaluation-decision.js';
import type { EvaluationReason } from '@domain/notification-preferences/types/evaluation-reason.js';
import type { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import type { EvaluationDateTime } from '@domain/notification-preferences/value-objects/evaluation-datetime.js';
import type { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import type { Region } from '@domain/notification-preferences/value-objects/region.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';

export interface EvaluateNotificationInput {
  readonly userId: UserId;
  readonly notificationType: NotificationType;
  readonly channel: Channel;
  readonly region: Region;
  readonly datetime: EvaluationDateTime;
}

export interface EvaluateNotificationOutput {
  readonly decision: Decision;
  readonly reason: EvaluationReason;
}
