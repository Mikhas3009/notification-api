import type { GlobalPolicy } from '@domain/notification-preferences/entities/global-policy.js';
import { isNotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { isChannel } from '@domain/notification-preferences/value-objects/channel.js';
import { isRegion } from '@domain/notification-preferences/value-objects/region.js';
import type { Selectable } from 'kysely';
import type { GlobalPoliciesTable } from '../schema.js';

export const GlobalPolicyMapper = {
  toDomain(row: Selectable<GlobalPoliciesTable>): GlobalPolicy {
    if (!isNotificationType(row.notification_type)) {
      throw new Error(`Unknown notification_type in global_policies: ${row.notification_type}`);
    }
    if (!isChannel(row.channel)) {
      throw new Error(`Unknown channel in global_policies: ${row.channel}`);
    }
    if (!isRegion(row.region)) {
      throw new Error(`Unknown region in global_policies: ${row.region}`);
    }
    return {
      notificationType: row.notification_type,
      channel: row.channel,
      region: row.region,
      allowed: row.allowed,
    };
  },
};
