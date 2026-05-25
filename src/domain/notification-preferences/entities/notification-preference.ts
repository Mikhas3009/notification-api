import type { Channel } from '../value-objects/channel.js';
import type { NotificationType } from '../value-objects/notification-type.js';

export const PreferenceSource = {
  Default: 'default',
  UserOverride: 'user_override',
} as const;

export type PreferenceSource = (typeof PreferenceSource)[keyof typeof PreferenceSource];

export interface NotificationPreference {
  readonly notificationType: NotificationType;
  readonly channel: Channel;
  readonly enabled: boolean;
  readonly source: PreferenceSource;
}
