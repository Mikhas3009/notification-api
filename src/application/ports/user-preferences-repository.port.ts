import type { UserPreferenceOverride } from '@domain/notification-preferences/entities/user-preference-override.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';

export interface UserPreferencesRepository {
  findByUserId(userId: UserId): Promise<readonly UserPreferenceOverride[]>;
  upsertMany(overrides: readonly UserPreferenceOverride[]): Promise<void>;
}
