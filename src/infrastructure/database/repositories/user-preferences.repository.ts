import { type Kysely, sql } from 'kysely';
import type { UserPreferenceOverride } from '@domain/notification-preferences/entities/user-preference-override.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import type { UserPreferencesRepository } from '@application/ports/user-preferences-repository.port.js';
import { executor } from '../executor.js';
import { UserPreferenceOverrideMapper } from '../mappers/user-preference-override.mapper.js';
import type { Database } from '../schema.js';

export class PostgresUserPreferencesRepository implements UserPreferencesRepository {
  public constructor(private readonly db: Kysely<Database>) {}

  public async findByUserId(userId: UserId): Promise<readonly UserPreferenceOverride[]> {
    const rows = await executor(this.db)
      .selectFrom('user_preference_overrides')
      .selectAll()
      .where('user_id', '=', userId)
      .execute();
    return rows.map(UserPreferenceOverrideMapper.toDomain);
  }

  public async upsertMany(overrides: readonly UserPreferenceOverride[]): Promise<void> {
    if (overrides.length === 0) {
      return;
    }
    const values = overrides.map(UserPreferenceOverrideMapper.toInsertable);

    await executor(this.db)
      .insertInto('user_preference_overrides')
      .values(values)
      .onConflict((oc) =>
        oc.columns(['user_id', 'notification_type', 'channel']).doUpdateSet({
          enabled: (eb) => eb.ref('excluded.enabled'),
          updated_at: sql`now()`,
        }),
      )
      .execute();
  }
}
