import type { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import type { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import type { QuietHours } from '@domain/notification-preferences/value-objects/quiet-hours.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';

export interface PreferenceUpdate {
  readonly notificationType: NotificationType;
  readonly channel: Channel;
  readonly enabled: boolean;
}

export interface UpdateUserPreferencesInput {
  readonly userId: UserId;
  readonly preferences?: readonly PreferenceUpdate[];
  readonly quietHours?: QuietHours;
}
