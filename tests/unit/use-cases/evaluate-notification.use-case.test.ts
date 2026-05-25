import { beforeEach, describe, expect, it } from 'vitest';
import { EvaluateNotificationUseCase } from '@application/use-cases/evaluate-notification.use-case.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { EvaluationDateTime } from '@domain/notification-preferences/value-objects/evaluation-datetime.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { Region } from '@domain/notification-preferences/value-objects/region.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { Decision } from '@domain/notification-preferences/types/evaluation-decision.js';
import { EvaluationReason } from '@domain/notification-preferences/types/evaluation-reason.js';
import {
  InMemoryDefaultPreferencesRepository,
  InMemoryGlobalPoliciesRepository,
  InMemoryUserPreferencesRepository,
  InMemoryUserQuietHoursRepository,
} from '../helpers/in-memory-repositories.js';
import { InMemoryPreferenceStateReader } from '../helpers/in-memory-preference-state-reader.js';

describe('EvaluateNotificationUseCase via in-memory bridge', () => {
  let defaults: InMemoryDefaultPreferencesRepository;
  let overrides: InMemoryUserPreferencesRepository;
  let policies: InMemoryGlobalPoliciesRepository;
  let quietHours: InMemoryUserQuietHoursRepository;
  let useCase: EvaluateNotificationUseCase;

  const userId = UserId.from('user-1');

  beforeEach(() => {
    defaults = new InMemoryDefaultPreferencesRepository([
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
      {
        notificationType: NotificationType.MarketingSms,
        channel: Channel.Sms,
        enabled: true,
      },
      {
        notificationType: NotificationType.MarketingPush,
        channel: Channel.Push,
        enabled: true,
      },
    ]);
    overrides = new InMemoryUserPreferencesRepository();
    policies = new InMemoryGlobalPoliciesRepository([
      {
        notificationType: NotificationType.MarketingSms,
        channel: Channel.Sms,
        region: Region.EU,
        allowed: false,
      },
    ]);
    quietHours = new InMemoryUserQuietHoursRepository();

    const reader = new InMemoryPreferenceStateReader(defaults, overrides, policies, quietHours);
    useCase = new EvaluateNotificationUseCase(reader);
  });

  it('denies marketing_sms in EU due to global policy', async () => {
    const decision = await useCase.execute({
      userId,
      notificationType: NotificationType.MarketingSms,
      channel: Channel.Sms,
      region: Region.EU,
      datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
    });

    expect(decision).toEqual({
      decision: Decision.Deny,
      reason: EvaluationReason.BlockedByGlobalPolicy,
    });
  });

  it('allows marketing_sms in US (no policy)', async () => {
    const decision = await useCase.execute({
      userId,
      notificationType: NotificationType.MarketingSms,
      channel: Channel.Sms,
      region: Region.US,
      datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
    });

    expect(decision.decision).toBe(Decision.Allow);
  });

  it('denies marketing_email when the default is off and there is no override', async () => {
    const decision = await useCase.execute({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      region: Region.US,
      datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
    });

    expect(decision).toEqual({
      decision: Decision.Deny,
      reason: EvaluationReason.DisabledByDefaultPreference,
    });
  });

  it('user override beats the default', async () => {
    await overrides.upsertMany([
      {
        userId,
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: true,
      },
    ]);

    const decision = await useCase.execute({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      region: Region.US,
      datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
    });

    expect(decision.decision).toBe(Decision.Allow);
    expect(decision.reason).toBe(EvaluationReason.Allowed);
  });

  it('global policy beats user override', async () => {
    await overrides.upsertMany([
      {
        userId,
        notificationType: NotificationType.MarketingSms,
        channel: Channel.Sms,
        enabled: true,
      },
    ]);

    const decision = await useCase.execute({
      userId,
      notificationType: NotificationType.MarketingSms,
      channel: Channel.Sms,
      region: Region.EU,
      datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
    });

    expect(decision).toEqual({
      decision: Decision.Deny,
      reason: EvaluationReason.BlockedByGlobalPolicy,
    });
  });

  it('quiet hours block marketing_push', async () => {
    await quietHours.upsert({
      userId,
      quietHours: {
        enabled: true,
        start: LocalTime.from('22:00'),
        end: LocalTime.from('08:00'),
        timezone: Timezone.from('UTC'),
      },
    });

    const decision = await useCase.execute({
      userId,
      notificationType: NotificationType.MarketingPush,
      channel: Channel.Push,
      region: Region.US,
      datetime: EvaluationDateTime.fromIso('2026-05-21T23:00:00Z'),
    });

    expect(decision).toEqual({
      decision: Decision.Deny,
      reason: EvaluationReason.BlockedByQuietHours,
    });
  });

  it('quiet hours do not block transactional_email', async () => {
    await quietHours.upsert({
      userId,
      quietHours: {
        enabled: true,
        start: LocalTime.from('22:00'),
        end: LocalTime.from('08:00'),
        timezone: Timezone.from('UTC'),
      },
    });

    const decision = await useCase.execute({
      userId,
      notificationType: NotificationType.TransactionalEmail,
      channel: Channel.Email,
      region: Region.US,
      datetime: EvaluationDateTime.fromIso('2026-05-21T23:00:00Z'),
    });

    expect(decision.decision).toBe(Decision.Allow);
  });

  it('returns stable reason for repeated identical evaluations', async () => {
    const input = {
      userId,
      notificationType: NotificationType.MarketingSms,
      channel: Channel.Sms,
      region: Region.EU,
      datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
    };

    const first = await useCase.execute(input);
    const second = await useCase.execute(input);
    const third = await useCase.execute(input);

    expect(first).toEqual(second);
    expect(second).toEqual(third);
  });
});
