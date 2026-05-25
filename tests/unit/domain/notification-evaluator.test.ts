import { describe, expect, it } from 'vitest';
import {
  NotificationEvaluator,
  type EvaluationContext,
  type EvaluationRequest,
} from '@domain/notification-preferences/services/notification-evaluator.js';
import { PreferenceSource } from '@domain/notification-preferences/entities/notification-preference.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { EvaluationDateTime } from '@domain/notification-preferences/value-objects/evaluation-datetime.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { Region } from '@domain/notification-preferences/value-objects/region.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { Decision } from '@domain/notification-preferences/types/evaluation-decision.js';
import { EvaluationReason } from '@domain/notification-preferences/types/evaluation-reason.js';

const baseRequest: EvaluationRequest = {
  notificationType: NotificationType.MarketingEmail,
  channel: Channel.Email,
  region: Region.EU,
  datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
};

function buildContext(overrides: Partial<EvaluationContext> = {}): EvaluationContext {
  return {
    globalPolicy: null,
    preference: {
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      enabled: true,
      source: PreferenceSource.Default,
    },
    quietHours: null,
    ...overrides,
  };
}

describe('NotificationEvaluator', () => {
  it('allows when nothing blocks the notification', () => {
    const decision = NotificationEvaluator.evaluate(baseRequest, buildContext());

    expect(decision).toEqual({
      decision: Decision.Allow,
      reason: EvaluationReason.Allowed,
    });
  });

  it('denies when a global policy forbids the (type, channel, region) combination', () => {
    const decision = NotificationEvaluator.evaluate(
      {
        ...baseRequest,
        notificationType: NotificationType.MarketingSms,
        channel: Channel.Sms,
      },
      buildContext({
        globalPolicy: {
          notificationType: NotificationType.MarketingSms,
          channel: Channel.Sms,
          region: Region.EU,
          allowed: false,
        },
      }),
    );

    expect(decision).toEqual({
      decision: Decision.Deny,
      reason: EvaluationReason.BlockedByGlobalPolicy,
    });
  });

  it('global policy beats a user override that would otherwise allow', () => {
    const decision = NotificationEvaluator.evaluate(baseRequest, {
      globalPolicy: {
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        region: Region.EU,
        allowed: false,
      },
      preference: {
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: true,
        source: PreferenceSource.UserOverride,
      },
      quietHours: null,
    });

    expect(decision.decision).toBe(Decision.Deny);
    expect(decision.reason).toBe(EvaluationReason.BlockedByGlobalPolicy);
  });

  it('denies with disabled_by_user_preference when the user disabled it', () => {
    const decision = NotificationEvaluator.evaluate(
      baseRequest,
      buildContext({
        preference: {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
          source: PreferenceSource.UserOverride,
        },
      }),
    );

    expect(decision).toEqual({
      decision: Decision.Deny,
      reason: EvaluationReason.DisabledByUserPreference,
    });
  });

  it('denies with disabled_by_default_preference when the default is disabled and no override exists', () => {
    const decision = NotificationEvaluator.evaluate(
      baseRequest,
      buildContext({
        preference: {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
          source: PreferenceSource.Default,
        },
      }),
    );

    expect(decision).toEqual({
      decision: Decision.Deny,
      reason: EvaluationReason.DisabledByDefaultPreference,
    });
  });

  it('blocks marketing push during quiet hours', () => {
    const decision = NotificationEvaluator.evaluate(
      {
        notificationType: NotificationType.MarketingPush,
        channel: Channel.Push,
        region: Region.EU,
        datetime: EvaluationDateTime.fromIso('2026-05-21T23:00:00Z'),
      },
      {
        globalPolicy: null,
        preference: {
          notificationType: NotificationType.MarketingPush,
          channel: Channel.Push,
          enabled: true,
          source: PreferenceSource.UserOverride,
        },
        quietHours: {
          enabled: true,
          start: LocalTime.from('22:00'),
          end: LocalTime.from('08:00'),
          timezone: Timezone.from('UTC'),
        },
      },
    );

    expect(decision).toEqual({
      decision: Decision.Deny,
      reason: EvaluationReason.BlockedByQuietHours,
    });
  });

  it('does not block transactional notifications during quiet hours', () => {
    const decision = NotificationEvaluator.evaluate(
      {
        notificationType: NotificationType.TransactionalEmail,
        channel: Channel.Email,
        region: Region.EU,
        datetime: EvaluationDateTime.fromIso('2026-05-21T23:00:00Z'),
      },
      {
        globalPolicy: null,
        preference: {
          notificationType: NotificationType.TransactionalEmail,
          channel: Channel.Email,
          enabled: true,
          source: PreferenceSource.Default,
        },
        quietHours: {
          enabled: true,
          start: LocalTime.from('22:00'),
          end: LocalTime.from('08:00'),
          timezone: Timezone.from('UTC'),
        },
      },
    );

    expect(decision).toEqual({
      decision: Decision.Allow,
      reason: EvaluationReason.Allowed,
    });
  });

  it('allows when no preference exists at all (no default, no override, no policy)', () => {
    const decision = NotificationEvaluator.evaluate(
      baseRequest,
      buildContext({ preference: null }),
    );

    expect(decision.decision).toBe(Decision.Allow);
  });
});
