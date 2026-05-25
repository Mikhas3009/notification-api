import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { KyselyDatabaseHandle } from '@infrastructure/database/kysely-database.js';
import { PostgresUserQuietHoursRepository } from '@infrastructure/database/repositories/user-quiet-hours.repository.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { createTestDatabase, truncateAll } from '../helpers/test-database.js';

describe('PostgresUserQuietHoursRepository', () => {
  let handle: KyselyDatabaseHandle;
  let repo: PostgresUserQuietHoursRepository;

  const userId = UserId.from('user-1');

  beforeAll(async () => {
    handle = await createTestDatabase();
    repo = new PostgresUserQuietHoursRepository(handle.db);
  });

  afterAll(async () => {
    await handle.close();
  });

  beforeEach(async () => {
    await truncateAll(handle);
  });

  it('persists and reads back quiet hours', async () => {
    const value = {
      userId,
      quietHours: {
        enabled: true,
        start: LocalTime.from('22:00'),
        end: LocalTime.from('08:00'),
        timezone: Timezone.from('Europe/Amsterdam'),
      },
    };

    await repo.upsert(value);
    const saved = await repo.findByUserId(userId);

    expect(saved).toEqual(value);
  });

  it('is idempotent — same upsert twice keeps a single row', async () => {
    const value = {
      userId,
      quietHours: {
        enabled: true,
        start: LocalTime.from('22:00'),
        end: LocalTime.from('08:00'),
        timezone: Timezone.from('Europe/Amsterdam'),
      },
    };

    await repo.upsert(value);
    await repo.upsert(value);

    const count = await handle.db
      .selectFrom('user_quiet_hours')
      .select(handle.db.fn.count<string>('id').as('c'))
      .executeTakeFirstOrThrow();
    expect(Number(count.c)).toBe(1);
  });

  it('updates fields on conflict', async () => {
    await repo.upsert({
      userId,
      quietHours: {
        enabled: true,
        start: LocalTime.from('22:00'),
        end: LocalTime.from('08:00'),
        timezone: Timezone.from('Europe/Amsterdam'),
      },
    });

    await repo.upsert({
      userId,
      quietHours: {
        enabled: false,
        start: LocalTime.from('23:00'),
        end: LocalTime.from('07:00'),
        timezone: Timezone.from('UTC'),
      },
    });

    const saved = await repo.findByUserId(userId);
    expect(saved?.quietHours.enabled).toBe(false);
    expect(saved?.quietHours.start).toBe('23:00');
    expect(saved?.quietHours.timezone).toBe('UTC');
  });

  it('returns null for missing user', async () => {
    const saved = await repo.findByUserId(UserId.from('ghost'));
    expect(saved).toBeNull();
  });
});
