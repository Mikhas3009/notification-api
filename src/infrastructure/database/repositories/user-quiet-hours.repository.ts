import { type Kysely, sql } from 'kysely';
import type { UserQuietHours } from '@domain/notification-preferences/entities/user-quiet-hours.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import type { UserQuietHoursRepository } from '@application/ports/user-quiet-hours-repository.port.js';
import { executor } from '../executor.js';
import { UserQuietHoursMapper } from '../mappers/user-quiet-hours.mapper.js';
import type { Database } from '../schema.js';

export class PostgresUserQuietHoursRepository implements UserQuietHoursRepository {
  public constructor(private readonly db: Kysely<Database>) {}

  public async findByUserId(userId: UserId): Promise<UserQuietHours | null> {
    const row = await executor(this.db)
      .selectFrom('user_quiet_hours')
      .selectAll()
      .where('user_id', '=', userId)
      .executeTakeFirst();
    return row ? UserQuietHoursMapper.toDomain(row) : null;
  }

  public async upsert(value: UserQuietHours): Promise<void> {
    const insertable = UserQuietHoursMapper.toInsertable(value);
    await executor(this.db)
      .insertInto('user_quiet_hours')
      .values(insertable)
      .onConflict((oc) =>
        oc.column('user_id').doUpdateSet({
          enabled: (eb) => eb.ref('excluded.enabled'),
          start_time: (eb) => eb.ref('excluded.start_time'),
          end_time: (eb) => eb.ref('excluded.end_time'),
          timezone: (eb) => eb.ref('excluded.timezone'),
          updated_at: sql`now()`,
        }),
      )
      .execute();
  }
}
