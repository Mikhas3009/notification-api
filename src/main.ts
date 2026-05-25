import { buildContainer } from './composition/container.js';
import { loadAppConfig } from './infrastructure/config/env.js';
import { createKyselyDatabase } from './infrastructure/database/kysely-database.js';
import { buildMigrator } from './infrastructure/database/migrator.js';

async function runMigrationsOnce(connectionString: string, poolMax: number): Promise<void> {
  const handle = createKyselyDatabase({ connectionString, poolMax });
  try {
    const migrator = buildMigrator(handle.db);
    const { error } = await migrator.migrateToLatest();
    if (error) {
      throw error instanceof Error ? error : new Error(String(error));
    }
  } finally {
    await handle.close();
  }
}

async function main(): Promise<void> {
  const config = loadAppConfig();
  await runMigrationsOnce(config.database.url, config.database.poolMax);

  const container = buildContainer(config);

  const shutdown = async (signal: string): Promise<void> => {
    container.logger.info({ signal }, 'shutdown.start');
    try {
      await container.close();
      container.logger.info({}, 'shutdown.complete');
      process.exit(0);
    } catch (error: unknown) {
      container.logger.error(
        { err: error instanceof Error ? error.message : String(error) },
        'shutdown.error',
      );
      process.exit(1);
    }
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  try {
    await container.app.listen({ host: config.http.host, port: config.http.port });
    container.logger.info(
      { host: config.http.host, port: config.http.port },
      'server.listening',
    );
  } catch (error: unknown) {
    container.logger.error(
      { err: error instanceof Error ? error.message : String(error) },
      'server.startup_failed',
    );
    await container.close();
    process.exit(1);
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
  process.exit(1);
});
