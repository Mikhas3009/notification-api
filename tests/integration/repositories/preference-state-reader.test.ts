import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { KyselyDatabaseHandle } from '@infrastructure/database/kysely-database.js';
import { PostgresDefaultPreferencesRepository } from '@infrastructure/database/repositories/default-preferences.repository.js';
import { PostgresGlobalPoliciesRepository } from '@infrastructure/database/repositories/global-policies.repository.js';
import { PostgresPreferenceStateReader } from '@infrastructure/database/repositories/postgres-preference-state-reader.js';
import { PostgresUserPreferencesRepository } from '@infrastructure/database/repositories/user-preferences.repository.js';
import { PostgresUserQuietHoursRepository } from '@infrastructure/database/repositories/user-quiet-hours.repository.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { Region } from '@domain/notification-preferences/value-objects/region.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { PreferenceSource } from '@domain/notification-preferences/entities/notification-preference.js';
import {
  createTestDatabase,
  seedDefaults,
  seedGlobalPolicies,
  truncateAll,
} from '../helpers/test-database.js';

describe('PostgresPreferenceStateReader (Bridge implementation)', () => {
  let handle: KyselyDatabaseHandle;
  let reader: PostgresPreferenceStateReader;
  let userPrefs: PostgresUserPreferencesRepository;
  let userQuiet: PostgresUserQuietHoursRepository;

  const userId = UserId.from('user-1');

  beforeAll(async () => {
    handle = await createTestDatabase();
    const defaults = new PostgresDefaultPreferencesRepository(handle.db);
    userPrefs = new PostgresUserPreferencesRepository(handle.db);
    const policies = new PostgresGlobalPoliciesRepository(handle.db);
    userQuiet = new PostgresUserQuietHoursRepository(handle.db);
    reader = new PostgresPreferenceStateReader(defaults, userPrefs, policies, userQuiet);
  });

  afterAll(async () => {
    await handle.close();
  });

  beforeEach(async () => {
    await truncateAll(handle);
    await seedDefaults(handle);
    await seedGlobalPolicies(handle);
  });

  it('returns default preference and no quiet hours / policy for a generic query', async () => {
    const snapshot = await reader.load({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      region: Region.US,
    });

    expect(snapshot.preference?.enabled).toBe(false);
    expect(snapshot.preference?.source).toBe(PreferenceSource.Default);
    expect(snapshot.globalPolicy).toBeNull();
    expect(snapshot.quietHours).toBeNull();
  });

  it('returns the global policy when one matches', async () => {
    const snapshot = await reader.load({
      userId,
      notificationType: NotificationType.MarketingSms,
      channel: Channel.Sms,
      region: Region.EU,
    });

    expect(snapshot.globalPolicy?.allowed).toBe(false);
  });

  it('returns user override instead of default when present', async () => {
    await userPrefs.upsertMany([
      {
        userId,
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: true,
      },
    ]);

    const snapshot = await reader.load({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      region: Region.US,
    });

    expect(snapshot.preference?.enabled).toBe(true);
    expect(snapshot.preference?.source).toBe(PreferenceSource.UserOverride);
  });

  it('returns the user quiet hours', async () => {
    await userQuiet.upsert({
      userId,
      quietHours: {
        enabled: true,
        start: LocalTime.from('22:00'),
        end: LocalTime.from('08:00'),
        timezone: Timezone.from('Europe/Amsterdam'),
      },
    });

    const snapshot = await reader.load({
      userId,
      notificationType: NotificationType.MarketingPush,
      channel: Channel.Push,
      region: Region.US,
    });

    expect(snapshot.quietHours).not.toBeNull();
    expect(snapshot.quietHours?.start).toBe('22:00');
  });
});
