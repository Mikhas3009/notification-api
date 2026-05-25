import type { Channel } from '../value-objects/channel.js';
import type { NotificationType } from '../value-objects/notification-type.js';
import type { Region } from '../value-objects/region.js';

export interface GlobalPolicy {
  readonly notificationType: NotificationType;
  readonly channel: Channel;
  readonly region: Region;
  readonly allowed: boolean;
}
