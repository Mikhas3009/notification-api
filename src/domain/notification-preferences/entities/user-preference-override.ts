import type { Channel } from '../value-objects/channel.js';
import type { NotificationType } from '../value-objects/notification-type.js';
import type { UserId } from '../value-objects/user-id.js';

export interface UserPreferenceOverride {
  readonly userId: UserId;
  readonly notificationType: NotificationType;
  readonly channel: Channel;
  readonly enabled: boolean;
}
