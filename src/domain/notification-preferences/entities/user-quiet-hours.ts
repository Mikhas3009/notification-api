import type { QuietHours } from '../value-objects/quiet-hours.js';
import type { UserId } from '../value-objects/user-id.js';

export interface UserQuietHours {
  readonly userId: UserId;
  readonly quietHours: QuietHours;
}
