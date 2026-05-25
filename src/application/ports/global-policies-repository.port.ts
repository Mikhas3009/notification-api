import type { GlobalPolicy } from '@domain/notification-preferences/entities/global-policy.js';
import type { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import type { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import type { Region } from '@domain/notification-preferences/value-objects/region.js';

export interface GlobalPoliciesRepository {
  find(query: {
    notificationType: NotificationType;
    channel: Channel;
    region: Region;
  }): Promise<GlobalPolicy | null>;
}
