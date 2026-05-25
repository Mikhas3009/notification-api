import { loadAppConfig } from '../src/infrastructure/config/env.js';
import { createKyselyDatabase } from '../src/infrastructure/database/kysely-database.js';
import { buildMigrator } from '../src/infrastructure/database/migrator.js';

async function main(): Promise<void> {
  const direction = process.argv[2] ?? 'up';
  if (direction !== 'up' && direction !== 'down') {
    throw new Error(`Unknown migration direction: ${direction}. Use "up" or "down".`);
  }

  const config = loadAppConfig();
  const handle = createKyselyDatabase({
    connectionString: config.database.url,
    poolMax: config.database.poolMax,
  });
  const migrator = buildMigrator(handle.db);

  try {
    const { error, results } =
      direction === 'up' ? await migrator.migrateToLatest() : await migrator.migrateDown();

    if (results) {
      for (const result of results) {
        const tag = result.status === 'Success' ? 'OK' : 'ERR';
        process.stdout.write(`[${tag}] ${result.direction} ${result.migrationName}\n`);
      }
    }

    if (error) {
      process.stderr.write(`Migration failed: ${String(error)}\n`);
      process.exit(1);
    }
  } finally {
    await handle.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${String(error)}\n`);
  process.exit(1);
});
