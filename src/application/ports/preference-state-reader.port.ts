import type { GlobalPolicy } from '@domain/notification-preferences/entities/global-policy.js';
import type { NotificationPreference } from '@domain/notification-preferences/entities/notification-preference.js';
import type { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import type { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import type { QuietHours } from '@domain/notification-preferences/value-objects/quiet-hours.js';
import type { Region } from '@domain/notification-preferences/value-objects/region.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';

export interface EvaluationStateQuery {
  readonly userId: UserId;
  readonly notificationType: NotificationType;
  readonly channel: Channel;
  readonly region: Region;
}

export interface EvaluationStateSnapshot {
  readonly globalPolicy: GlobalPolicy | null;
  readonly preference: NotificationPreference | null;
  readonly quietHours: QuietHours | null;
}

export interface PreferenceStateReader {
  load(query: EvaluationStateQuery): Promise<EvaluationStateSnapshot>;
}
