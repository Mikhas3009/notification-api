import { describe, expect, it } from 'vitest';
import { PreferenceResolver } from '@domain/notification-preferences/services/preference-resolver.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { PreferenceSource } from '@domain/notification-preferences/entities/notification-preference.js';

describe('PreferenceResolver', () => {
  const userId = UserId.from('user-1');

  it('returns defaults when the user has no overrides', () => {
    const lookup = PreferenceResolver.resolve(
      [
        {
          notificationType: NotificationType.TransactionalEmail,
          channel: Channel.Email,
          enabled: true,
        },
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
        },
      ],
      [],
    );

    const transactional = lookup.for(NotificationType.TransactionalEmail, Channel.Email);
    const marketing = lookup.for(NotificationType.MarketingEmail, Channel.Email);

    expect(transactional).toEqual({
      notificationType: NotificationType.TransactionalEmail,
      channel: Channel.Email,
      enabled: true,
      source: PreferenceSource.Default,
    });
    expect(marketing).toEqual({
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      enabled: false,
      source: PreferenceSource.Default,
    });
  });

  it('replaces a default with a user override for the same (type, channel)', () => {
    const lookup = PreferenceResolver.resolve(
      [
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: true,
        },
      ],
      [
        {
          userId,
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
        },
      ],
    );

    const effective = lookup.for(NotificationType.MarketingEmail, Channel.Email);

    expect(effective).toEqual({
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      enabled: false,
      source: PreferenceSource.UserOverride,
    });
  });

  it('does not touch other (type, channel) combinations when applying overrides', () => {
    const lookup = PreferenceResolver.resolve(
      [
        {
          notificationType: NotificationType.TransactionalEmail,
          channel: Channel.Email,
          enabled: true,
        },
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: true,
        },
      ],
      [
        {
          userId,
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
        },
      ],
    );

    expect(lookup.for(NotificationType.TransactionalEmail, Channel.Email)?.source).toBe(
      PreferenceSource.Default,
    );
    expect(lookup.for(NotificationType.TransactionalEmail, Channel.Email)?.enabled).toBe(true);
  });

  it('returns null when no default and no override exist for a (type, channel)', () => {
    const lookup = PreferenceResolver.resolve([], []);
    expect(lookup.for(NotificationType.MarketingPush, Channel.Push)).toBeNull();
  });

  it('lists all effective preferences', () => {
    const lookup = PreferenceResolver.resolve(
      [
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: true,
        },
      ],
      [
        {
          userId,
          notificationType: NotificationType.MarketingPush,
          channel: Channel.Push,
          enabled: false,
        },
      ],
    );

    const list = lookup.list();
    expect(list).toHaveLength(2);
  });
});
