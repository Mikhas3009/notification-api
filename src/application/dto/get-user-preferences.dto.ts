import type { NotificationPreference } from '@domain/notification-preferences/entities/notification-preference.js';
import type { QuietHours } from '@domain/notification-preferences/value-objects/quiet-hours.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';

export interface GetUserPreferencesInput {
  readonly userId: UserId;
}

export interface GetUserPreferencesOutput {
  readonly userId: UserId;
  readonly preferences: readonly NotificationPreference[];
  readonly quietHours: QuietHours | null;
}
