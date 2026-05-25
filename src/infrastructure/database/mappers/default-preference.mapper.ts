import type { DefaultPreference } from '@domain/notification-preferences/entities/default-preference.js';
import { isNotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { isChannel } from '@domain/notification-preferences/value-objects/channel.js';
import type { Selectable } from 'kysely';
import type { DefaultPreferencesTable } from '../schema.js';

export const DefaultPreferenceMapper = {
  toDomain(row: Selectable<DefaultPreferencesTable>): DefaultPreference {
    if (!isNotificationType(row.notification_type)) {
      throw new Error(
        `Unknown notification_type in default_preferences: ${row.notification_type}`,
      );
    }
    if (!isChannel(row.channel)) {
      throw new Error(`Unknown channel in default_preferences: ${row.channel}`);
    }
    return {
      notificationType: row.notification_type,
      channel: row.channel,
      enabled: row.enabled,
    };
  },
};
