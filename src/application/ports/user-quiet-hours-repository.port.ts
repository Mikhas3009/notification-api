import type { UserQuietHours } from '@domain/notification-preferences/entities/user-quiet-hours.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';

export interface UserQuietHoursRepository {
  findByUserId(userId: UserId): Promise<UserQuietHours | null>;
  upsert(value: UserQuietHours): Promise<void>;
}
