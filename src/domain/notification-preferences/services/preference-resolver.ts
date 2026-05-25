import type { Channel } from '../value-objects/channel.js';
import type { NotificationType } from '../value-objects/notification-type.js';
import type { DefaultPreference } from '../entities/default-preference.js';
import type { UserPreferenceOverride } from '../entities/user-preference-override.js';
import { NotificationPreference, PreferenceSource } from '../entities/notification-preference.js';

export interface EffectivePreferenceLookup {
  for(type: NotificationType, channel: Channel): NotificationPreference | null;
  list(): readonly NotificationPreference[];
}

export const PreferenceResolver = {
  resolve(
    defaults: readonly DefaultPreference[],
    overrides: readonly UserPreferenceOverride[],
  ): EffectivePreferenceLookup {
    const effective = new Map<string, NotificationPreference>();

    for (const pref of defaults) {
      effective.set(key(pref.notificationType, pref.channel), {
        notificationType: pref.notificationType,
        channel: pref.channel,
        enabled: pref.enabled,
        source: PreferenceSource.Default,
      });
    }

    for (const override of overrides) {
      effective.set(key(override.notificationType, override.channel), {
        notificationType: override.notificationType,
        channel: override.channel,
        enabled: override.enabled,
        source: PreferenceSource.UserOverride,
      });
    }

    return {
      for(type: NotificationType, channel: Channel): NotificationPreference | null {
        return effective.get(key(type, channel)) ?? null;
      },
      list(): readonly NotificationPreference[] {
        return Array.from(effective.values());
      },
    };
  },
};

function key(type: NotificationType, channel: Channel): string {
  return `${type}::${channel}`;
}
