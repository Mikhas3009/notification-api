import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { KyselyDatabaseHandle } from '@infrastructure/database/kysely-database.js';
import {
  createTestDatabase,
  seedDefaults,
  seedGlobalPolicies,
  truncateAll,
} from '../helpers/test-database.js';
import { buildTestServer } from '../helpers/build-test-server.js';

describe('GET /users/:id/preferences', () => {
  let handle: KyselyDatabaseHandle;
  let app: FastifyInstance;

  beforeAll(async () => {
    handle = await createTestDatabase();
    app = buildTestServer(handle).app;
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await handle.close();
  });

  beforeEach(async () => {
    await truncateAll(handle);
    await seedDefaults(handle);
    await seedGlobalPolicies(handle);
  });

  it('returns defaults for a brand-new user', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/users/user-1/preferences',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as {
      userId: string;
      preferences: Array<{ notificationType: string; enabled: boolean; source: string }>;
      quietHours: unknown;
    };

    expect(body.userId).toBe('user-1');
    expect(body.quietHours).toBeNull();
    const transactional = body.preferences.find(
      (p) => p.notificationType === 'transactional_email',
    );
    expect(transactional?.enabled).toBe(true);
    expect(transactional?.source).toBe('default');

    const marketingEmail = body.preferences.find((p) => p.notificationType === 'marketing_email');
    expect(marketingEmail?.enabled).toBe(false);
  });

  it('reflects a user override in the returned source', async () => {
    await app.inject({
      method: 'POST',
      url: '/users/user-1/preferences',
      payload: {
        preferences: [
          {
            notificationType: 'marketing_email',
            channel: 'email',
            enabled: true,
          },
        ],
      },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/users/user-1/preferences',
    });

    const body = response.json() as {
      preferences: Array<{ notificationType: string; enabled: boolean; source: string }>;
    };
    const marketingEmail = body.preferences.find((p) => p.notificationType === 'marketing_email');
    expect(marketingEmail?.enabled).toBe(true);
    expect(marketingEmail?.source).toBe('user_override');
  });
});

describe('POST /users/:id/preferences', () => {
  let handle: KyselyDatabaseHandle;
  let app: FastifyInstance;

  beforeAll(async () => {
    handle = await createTestDatabase();
    app = buildTestServer(handle).app;
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await handle.close();
  });

  beforeEach(async () => {
    await truncateAll(handle);
    await seedDefaults(handle);
  });

  it('persists preferences and returns 204', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users/user-1/preferences',
      payload: {
        preferences: [
          {
            notificationType: 'marketing_email',
            channel: 'email',
            enabled: false,
          },
        ],
      },
    });

    expect(response.statusCode).toBe(204);

    const getResponse = await app.inject({
      method: 'GET',
      url: '/users/user-1/preferences',
    });
    const body = getResponse.json() as {
      preferences: Array<{ notificationType: string; enabled: boolean; source: string }>;
    };
    const marketingEmail = body.preferences.find((p) => p.notificationType === 'marketing_email');
    expect(marketingEmail?.source).toBe('user_override');
    expect(marketingEmail?.enabled).toBe(false);
  });

  it('persists quiet hours alone', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users/user-1/preferences',
      payload: {
        quietHours: {
          enabled: true,
          start: '22:00',
          end: '08:00',
          timezone: 'Europe/Amsterdam',
        },
      },
    });

    expect(response.statusCode).toBe(204);

    const getResponse = await app.inject({
      method: 'GET',
      url: '/users/user-1/preferences',
    });
    const body = getResponse.json() as {
      quietHours: { enabled: boolean; start: string; end: string; timezone: string } | null;
    };
    expect(body.quietHours).toEqual({
      enabled: true,
      start: '22:00',
      end: '08:00',
      timezone: 'Europe/Amsterdam',
    });
  });

  it('is idempotent — same payload twice keeps a single override', async () => {
    const payload = {
      preferences: [
        {
          notificationType: 'marketing_email',
          channel: 'email',
          enabled: false,
        },
      ],
    };

    await app.inject({ method: 'POST', url: '/users/user-1/preferences', payload });
    await app.inject({ method: 'POST', url: '/users/user-1/preferences', payload });

    const rows = await handle.db
      .selectFrom('user_preference_overrides')
      .where('user_id', '=', 'user-1')
      .selectAll()
      .execute();
    expect(rows).toHaveLength(1);
  });

  it('rejects an empty body with 400', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users/user-1/preferences',
      payload: {},
    });

    expect(response.statusCode).toBe(400);
  });

  it('rejects an unknown notification type with 400', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users/user-1/preferences',
      payload: {
        preferences: [
          { notificationType: 'not_a_real_type', channel: 'email', enabled: true },
        ],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('rejects an invalid timezone with 400', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users/user-1/preferences',
      payload: {
        quietHours: {
          enabled: true,
          start: '22:00',
          end: '08:00',
          timezone: 'Mars/Olympus',
        },
      },
    });

    expect(response.statusCode).toBe(400);
  });
});
