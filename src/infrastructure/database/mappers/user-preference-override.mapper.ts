import type { UserPreferenceOverride } from '@domain/notification-preferences/entities/user-preference-override.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { isNotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { isChannel } from '@domain/notification-preferences/value-objects/channel.js';
import type { Insertable, Selectable } from 'kysely';
import type { UserPreferenceOverridesTable } from '../schema.js';

export const UserPreferenceOverrideMapper = {
  toDomain(row: Selectable<UserPreferenceOverridesTable>): UserPreferenceOverride {
    if (!isNotificationType(row.notification_type)) {
      throw new Error(
        `Unknown notification_type in user_preference_overrides: ${row.notification_type}`,
      );
    }
    if (!isChannel(row.channel)) {
      throw new Error(`Unknown channel in user_preference_overrides: ${row.channel}`);
    }
    return {
      userId: UserId.from(row.user_id),
      notificationType: row.notification_type,
      channel: row.channel,
      enabled: row.enabled,
    };
  },

  toInsertable(value: UserPreferenceOverride): Insertable<UserPreferenceOverridesTable> {
    return {
      user_id: value.userId,
      notification_type: value.notificationType,
      channel: value.channel,
      enabled: value.enabled,
    };
  },
};
