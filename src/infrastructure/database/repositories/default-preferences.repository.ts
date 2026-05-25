import type { Kysely } from 'kysely';
import type { DefaultPreference } from '@domain/notification-preferences/entities/default-preference.js';
import type { DefaultPreferencesRepository } from '@application/ports/default-preferences-repository.port.js';
import { executor } from '../executor.js';
import { DefaultPreferenceMapper } from '../mappers/default-preference.mapper.js';
import type { Database } from '../schema.js';

export class PostgresDefaultPreferencesRepository implements DefaultPreferencesRepository {
  public constructor(private readonly db: Kysely<Database>) {}

  public async findAll(): Promise<readonly DefaultPreference[]> {
    const rows = await executor(this.db)
      .selectFrom('default_preferences')
      .selectAll()
      .execute();
    return rows.map(DefaultPreferenceMapper.toDomain);
  }
}
