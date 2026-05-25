import type { DefaultPreference } from '@domain/notification-preferences/entities/default-preference.js';
import type { GlobalPolicy } from '@domain/notification-preferences/entities/global-policy.js';
import type { UserPreferenceOverride } from '@domain/notification-preferences/entities/user-preference-override.js';
import type { UserQuietHours } from '@domain/notification-preferences/entities/user-quiet-hours.js';
import type { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import type { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import type { Region } from '@domain/notification-preferences/value-objects/region.js';
import type { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import type { DefaultPreferencesRepository } from '@application/ports/default-preferences-repository.port.js';
import type { GlobalPoliciesRepository } from '@application/ports/global-policies-repository.port.js';
import type { UserPreferencesRepository } from '@application/ports/user-preferences-repository.port.js';
import type { UserQuietHoursRepository } from '@application/ports/user-quiet-hours-repository.port.js';

function overrideKey(o: { userId: UserId; notificationType: NotificationType; channel: Channel }) {
  return `${o.userId}::${o.notificationType}::${o.channel}`;
}

function policyKey(p: {
  notificationType: NotificationType;
  channel: Channel;
  region: Region;
}) {
  return `${p.notificationType}::${p.channel}::${p.region}`;
}

export class InMemoryDefaultPreferencesRepository implements DefaultPreferencesRepository {
  private readonly data: DefaultPreference[] = [];

  public constructor(seed: readonly DefaultPreference[] = []) {
    this.data.push(...seed);
  }

  public findAll(): Promise<readonly DefaultPreference[]> {
    return Promise.resolve([...this.data]);
  }
}

export class InMemoryUserPreferencesRepository implements UserPreferencesRepository {
  private readonly data = new Map<string, UserPreferenceOverride>();

  public findByUserId(userId: UserId): Promise<readonly UserPreferenceOverride[]> {
    const result: UserPreferenceOverride[] = [];
    for (const value of this.data.values()) {
      if (value.userId === userId) {
        result.push(value);
      }
    }
    return Promise.resolve(result);
  }

  public upsertMany(overrides: readonly UserPreferenceOverride[]): Promise<void> {
    for (const override of overrides) {
      this.data.set(overrideKey(override), override);
    }
    return Promise.resolve();
  }

  public size(): number {
    return this.data.size;
  }
}

export class InMemoryUserQuietHoursRepository implements UserQuietHoursRepository {
  private readonly data = new Map<string, UserQuietHours>();

  public findByUserId(userId: UserId): Promise<UserQuietHours | null> {
    return Promise.resolve(this.data.get(userId) ?? null);
  }

  public upsert(value: UserQuietHours): Promise<void> {
    this.data.set(value.userId, value);
    return Promise.resolve();
  }

  public size(): number {
    return this.data.size;
  }
}

export class InMemoryGlobalPoliciesRepository implements GlobalPoliciesRepository {
  private readonly data = new Map<string, GlobalPolicy>();

  public constructor(seed: readonly GlobalPolicy[] = []) {
    for (const policy of seed) {
      this.data.set(policyKey(policy), policy);
    }
  }

  public find(query: {
    notificationType: NotificationType;
    channel: Channel;
    region: Region;
  }): Promise<GlobalPolicy | null> {
    return Promise.resolve(this.data.get(policyKey(query)) ?? null);
  }
}
