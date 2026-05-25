import { type Kysely, type Migration, type MigrationProvider, Migrator } from 'kysely';
import * as initial from './migrations/001_initial.js';
import type { Database } from './schema.js';

const migrations: Record<string, Migration> = {
  '001_initial': { up: initial.up, down: initial.down },
};

class StaticMigrationProvider implements MigrationProvider {
  public getMigrations(): Promise<Record<string, Migration>> {
    return Promise.resolve(migrations);
  }
}

export function buildMigrator(db: Kysely<Database>): Migrator {
  return new Migrator({
    db,
    provider: new StaticMigrationProvider(),
  });
}
