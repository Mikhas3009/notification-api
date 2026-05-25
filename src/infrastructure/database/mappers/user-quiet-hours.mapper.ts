import type { UserQuietHours } from '@domain/notification-preferences/entities/user-quiet-hours.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import type { Insertable, Selectable } from 'kysely';
import type { UserQuietHoursTable } from '../schema.js';

export const UserQuietHoursMapper = {
  toDomain(row: Selectable<UserQuietHoursTable>): UserQuietHours {
    return {
      userId: UserId.from(row.user_id),
      quietHours: {
        enabled: row.enabled,
        start: LocalTime.from(row.start_time),
        end: LocalTime.from(row.end_time),
        timezone: Timezone.from(row.timezone),
      },
    };
  },

  toInsertable(value: UserQuietHours): Insertable<UserQuietHoursTable> {
    return {
      user_id: value.userId,
      enabled: value.quietHours.enabled,
      start_time: value.quietHours.start,
      end_time: value.quietHours.end,
      timezone: value.quietHours.timezone,
    };
  },
};
