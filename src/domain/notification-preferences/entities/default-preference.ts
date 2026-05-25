import type { Channel } from '../value-objects/channel.js';
import type { NotificationType } from '../value-objects/notification-type.js';

export interface DefaultPreference {
  readonly notificationType: NotificationType;
  readonly channel: Channel;
  readonly enabled: boolean;
}
