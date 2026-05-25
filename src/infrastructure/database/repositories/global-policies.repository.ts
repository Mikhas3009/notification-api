import type { Kysely } from 'kysely';
import type { GlobalPolicy } from '@domain/notification-preferences/entities/global-policy.js';
import type { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import type { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import type { Region } from '@domain/notification-preferences/value-objects/region.js';
import type { GlobalPoliciesRepository } from '@application/ports/global-policies-repository.port.js';
import { executor } from '../executor.js';
import { GlobalPolicyMapper } from '../mappers/global-policy.mapper.js';
import type { Database } from '../schema.js';

export class PostgresGlobalPoliciesRepository implements GlobalPoliciesRepository {
  public constructor(private readonly db: Kysely<Database>) {}

  public async find(query: {
    notificationType: NotificationType;
    channel: Channel;
    region: Region;
  }): Promise<GlobalPolicy | null> {
    const row = await executor(this.db)
      .selectFrom('global_policies')
      .selectAll()
      .where('notification_type', '=', query.notificationType)
      .where('channel', '=', query.channel)
      .where('region', '=', query.region)
      .executeTakeFirst();
    return row ? GlobalPolicyMapper.toDomain(row) : null;
  }
}
