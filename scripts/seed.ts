import { sql } from 'kysely';
import { loadAppConfig } from '../src/infrastructure/config/env.js';
import { createKyselyDatabase } from '../src/infrastructure/database/kysely-database.js';

interface DefaultRow {
  notification_type: string;
  channel: string;
  enabled: boolean;
}

interface PolicyRow {
  notification_type: string;
  channel: string;
  region: string;
  allowed: boolean;
}

const DEFAULT_PREFERENCES: readonly DefaultRow[] = [
  { notification_type: 'transactional_email', channel: 'email', enabled: true },
  { notification_type: 'marketing_email', channel: 'email', enabled: false },
  { notification_type: 'marketing_sms', channel: 'sms', enabled: false },
  { notification_type: 'marketing_push', channel: 'push', enabled: true },
];

const GLOBAL_POLICIES: readonly PolicyRow[] = [
  {
    notification_type: 'marketing_sms',
    channel: 'sms',
    region: 'EU',
    allowed: false,
  },
];

async function main(): Promise<void> {
  const config = loadAppConfig();
  const handle = createKyselyDatabase({
    connectionString: config.database.url,
    poolMax: config.database.poolMax,
  });

  try {
    await handle.db
      .insertInto('default_preferences')
      .values(DEFAULT_PREFERENCES)
      .onConflict((oc) =>
        oc.columns(['notification_type', 'channel']).doUpdateSet({
          enabled: (eb) => eb.ref('excluded.enabled'),
          updated_at: sql`now()`,
        }),
      )
      .execute();

    await handle.db
      .insertInto('global_policies')
      .values(GLOBAL_POLICIES)
      .onConflict((oc) =>
        oc.columns(['notification_type', 'channel', 'region']).doUpdateSet({
          allowed: (eb) => eb.ref('excluded.allowed'),
          updated_at: sql`now()`,
        }),
      )
      .execute();

    process.stdout.write('Seed completed.\n');
  } finally {
    await handle.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${String(error)}\n`);
  process.exit(1);
});
