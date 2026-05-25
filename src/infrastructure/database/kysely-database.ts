import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { Database } from './schema.js';

export interface KyselyDatabaseHandle {
  readonly db: Kysely<Database>;
  readonly pool: pg.Pool;
  close(): Promise<void>;
}

export function createKyselyDatabase(params: {
  connectionString: string;
  poolMax: number;
}): KyselyDatabaseHandle {
  const pool = new pg.Pool({
    connectionString: params.connectionString,
    max: params.poolMax,
  });

  const db = new Kysely<Database>({
    dialect: new PostgresDialect({ pool }),
  });

  return {
    db,
    pool,
    async close() {
      await db.destroy();
    },
  };
}
