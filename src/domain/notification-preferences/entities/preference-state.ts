import type { QuietHours } from '../value-objects/quiet-hours.js';
import type { UserId } from '../value-objects/user-id.js';
import type { NotificationPreference } from './notification-preference.js';

export interface PreferenceState {
  readonly userId: UserId;
  readonly preferences: readonly NotificationPreference[];
  readonly quietHours: QuietHours | null;
}
