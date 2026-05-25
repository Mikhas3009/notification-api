import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('default_preferences')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('notification_type', 'varchar(64)', (col) => col.notNull())
    .addColumn('channel', 'varchar(64)', (col) => col.notNull())
    .addColumn('enabled', 'boolean', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint('default_preferences_type_channel_unique', [
      'notification_type',
      'channel',
    ])
    .execute();

  await db.schema
    .createTable('user_preference_overrides')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('user_id', 'varchar(128)', (col) => col.notNull())
    .addColumn('notification_type', 'varchar(64)', (col) => col.notNull())
    .addColumn('channel', 'varchar(64)', (col) => col.notNull())
    .addColumn('enabled', 'boolean', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint('user_preference_overrides_user_type_channel_unique', [
      'user_id',
      'notification_type',
      'channel',
    ])
    .execute();

  await db.schema
    .createIndex('user_preference_overrides_user_idx')
    .on('user_preference_overrides')
    .column('user_id')
    .execute();

  await db.schema
    .createTable('user_quiet_hours')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('user_id', 'varchar(128)', (col) => col.notNull().unique())
    .addColumn('enabled', 'boolean', (col) => col.notNull())
    .addColumn('start_time', 'varchar(5)', (col) => col.notNull())
    .addColumn('end_time', 'varchar(5)', (col) => col.notNull())
    .addColumn('timezone', 'varchar(64)', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .execute();

  await db.schema
    .createTable('global_policies')
    .addColumn('id', 'serial', (col) => col.primaryKey())
    .addColumn('notification_type', 'varchar(64)', (col) => col.notNull())
    .addColumn('channel', 'varchar(64)', (col) => col.notNull())
    .addColumn('region', 'varchar(32)', (col) => col.notNull())
    .addColumn('allowed', 'boolean', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint('global_policies_type_channel_region_unique', [
      'notification_type',
      'channel',
      'region',
    ])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('global_policies').ifExists().execute();
  await db.schema.dropTable('user_quiet_hours').ifExists().execute();
  await db.schema.dropTable('user_preference_overrides').ifExists().execute();
  await db.schema.dropTable('default_preferences').ifExists().execute();
}
