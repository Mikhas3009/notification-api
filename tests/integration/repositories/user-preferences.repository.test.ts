import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { KyselyDatabaseHandle } from '@infrastructure/database/kysely-database.js';
import { PostgresUserPreferencesRepository } from '@infrastructure/database/repositories/user-preferences.repository.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { createTestDatabase, truncateAll } from '../helpers/test-database.js';

describe('PostgresUserPreferencesRepository', () => {
  let handle: KyselyDatabaseHandle;
  let repo: PostgresUserPreferencesRepository;

  const userId = UserId.from('user-1');

  beforeAll(async () => {
    handle = await createTestDatabase();
    repo = new PostgresUserPreferencesRepository(handle.db);
  });

  afterAll(async () => {
    await handle.close();
  });

  beforeEach(async () => {
    await truncateAll(handle);
  });

  it('persists and reads back a single override', async () => {
    await repo.upsertMany([
      {
        userId,
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: false,
      },
    ]);

    const saved = await repo.findByUserId(userId);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toEqual({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      enabled: false,
    });
  });

  it('upserts twice idempotently — second write updates the same row', async () => {
    const override = {
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      enabled: false,
    };

    await repo.upsertMany([override]);
    await repo.upsertMany([override]);

    const saved = await repo.findByUserId(userId);
    expect(saved).toHaveLength(1);

    const count = await handle.db
      .selectFrom('user_preference_overrides')
      .where('user_id', '=', userId)
      .select(handle.db.fn.count<string>('id').as('c'))
      .executeTakeFirstOrThrow();
    expect(Number(count.c)).toBe(1);
  });

  it('changes the enabled flag on conflict', async () => {
    await repo.upsertMany([
      {
        userId,
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: false,
      },
    ]);
    await repo.upsertMany([
      {
        userId,
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: true,
      },
    ]);

    const saved = await repo.findByUserId(userId);
    expect(saved[0]?.enabled).toBe(true);
  });

  it('isolates overrides per user', async () => {
    const otherUser = UserId.from('user-2');

    await repo.upsertMany([
      {
        userId,
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: false,
      },
      {
        userId: otherUser,
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: true,
      },
    ]);

    const first = await repo.findByUserId(userId);
    const second = await repo.findByUserId(otherUser);

    expect(first).toHaveLength(1);
    expect(second).toHaveLength(1);
    expect(first[0]?.enabled).toBe(false);
    expect(second[0]?.enabled).toBe(true);
  });
});
