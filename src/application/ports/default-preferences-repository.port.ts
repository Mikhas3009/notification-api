import type { DefaultPreference } from '@domain/notification-preferences/entities/default-preference.js';

export interface DefaultPreferencesRepository {
  findAll(): Promise<readonly DefaultPreference[]>;
}
