import { sql } from 'kysely';
import { loadAppConfig } from '@infrastructure/config/env.js';
import {
  createKyselyDatabase,
  type KyselyDatabaseHandle,
} from '@infrastructure/database/kysely-database.js';
import { buildMigrator } from '@infrastructure/database/migrator.js';

const TRUNCATE_TABLES = [
  'user_preference_overrides',
  'user_quiet_hours',
  'default_preferences',
  'global_policies',
] as const;

export async function createTestDatabase(): Promise<KyselyDatabaseHandle> {
  const config = loadAppConfig();
  const handle = createKyselyDatabase({
    connectionString: config.database.url,
    poolMax: config.database.poolMax,
  });

  const migrator = buildMigrator(handle.db);
  const { error } = await migrator.migrateToLatest();
  if (error) {
    await handle.close();
    throw error instanceof Error ? error : new Error(String(error));
  }

  return handle;
}

export async function truncateAll(handle: KyselyDatabaseHandle): Promise<void> {
  await sql`truncate table ${sql.raw(TRUNCATE_TABLES.join(', '))} restart identity cascade`.execute(
    handle.db,
  );
}

export async function seedDefaults(handle: KyselyDatabaseHandle): Promise<void> {
  await handle.db
    .insertInto('default_preferences')
    .values([
      { notification_type: 'transactional_email', channel: 'email', enabled: true },
      { notification_type: 'marketing_email', channel: 'email', enabled: false },
      { notification_type: 'marketing_sms', channel: 'sms', enabled: false },
      { notification_type: 'marketing_push', channel: 'push', enabled: true },
    ])
    .execute();
}

export async function seedGlobalPolicies(handle: KyselyDatabaseHandle): Promise<void> {
  await handle.db
    .insertInto('global_policies')
    .values([
      {
        notification_type: 'marketing_sms',
        channel: 'sms',
        region: 'EU',
        allowed: false,
      },
    ])
    .execute();
}
