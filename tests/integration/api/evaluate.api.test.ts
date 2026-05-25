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

describe('POST /evaluate', () => {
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

  it('denies marketing_sms in EU due to global policy', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/evaluate',
      payload: {
        userId: 'user-1',
        notificationType: 'marketing_sms',
        channel: 'sms',
        region: 'EU',
        datetime: '2026-05-21T12:00:00Z',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      decision: 'deny',
      reason: 'blocked_by_global_policy',
    });
  });

  it('allows transactional_email even during quiet hours', async () => {
    await app.inject({
      method: 'POST',
      url: '/users/user-1/preferences',
      payload: {
        quietHours: {
          enabled: true,
          start: '22:00',
          end: '08:00',
          timezone: 'UTC',
        },
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/evaluate',
      payload: {
        userId: 'user-1',
        notificationType: 'transactional_email',
        channel: 'email',
        region: 'US',
        datetime: '2026-05-21T23:00:00Z',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      decision: 'allow',
      reason: 'allowed',
    });
  });

  it('denies marketing_push during quiet hours', async () => {
    await app.inject({
      method: 'POST',
      url: '/users/user-1/preferences',
      payload: {
        quietHours: {
          enabled: true,
          start: '22:00',
          end: '08:00',
          timezone: 'UTC',
        },
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/evaluate',
      payload: {
        userId: 'user-1',
        notificationType: 'marketing_push',
        channel: 'push',
        region: 'US',
        datetime: '2026-05-21T23:00:00Z',
      },
    });

    expect(response.json()).toEqual({
      decision: 'deny',
      reason: 'blocked_by_quiet_hours',
    });
  });

  it('rejects invalid input with 400', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/evaluate',
      payload: {
        userId: '',
        notificationType: 'marketing_email',
        channel: 'email',
        region: 'EU',
        datetime: '2026-05-21T12:00:00Z',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('rejects invalid datetime with 400', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/evaluate',
      payload: {
        userId: 'user-1',
        notificationType: 'marketing_email',
        channel: 'email',
        region: 'EU',
        datetime: 'not a date',
      },
    });

    expect(response.statusCode).toBe(400);
  });
});
