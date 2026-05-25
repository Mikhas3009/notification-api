import { beforeEach, describe, expect, it } from 'vitest';
import { UpdateUserPreferencesUseCase } from '@application/use-cases/update-user-preferences.use-case.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import {
  InMemoryUserPreferencesRepository,
  InMemoryUserQuietHoursRepository,
} from '../helpers/in-memory-repositories.js';

describe('UpdateUserPreferencesUseCase', () => {
  let preferences: InMemoryUserPreferencesRepository;
  let quietHours: InMemoryUserQuietHoursRepository;
  let useCase: UpdateUserPreferencesUseCase;

  const userId = UserId.from('user-1');

  beforeEach(() => {
    preferences = new InMemoryUserPreferencesRepository();
    quietHours = new InMemoryUserQuietHoursRepository();
    useCase = new UpdateUserPreferencesUseCase(preferences, quietHours);
  });

  it('persists a single preference override', async () => {
    await useCase.execute({
      userId,
      preferences: [
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
        },
      ],
    });

    const saved = await preferences.findByUserId(userId);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toEqual({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      enabled: false,
    });
  });

  it('persists quiet hours', async () => {
    const qh = {
      enabled: true,
      start: LocalTime.from('22:00'),
      end: LocalTime.from('08:00'),
      timezone: Timezone.from('Europe/Amsterdam'),
    };

    await useCase.execute({ userId, quietHours: qh });

    const saved = await quietHours.findByUserId(userId);
    expect(saved).toEqual({ userId, quietHours: qh });
  });

  it('is idempotent: applying the same preference update twice yields the same state', async () => {
    const input = {
      userId,
      preferences: [
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
        },
      ],
    };

    await useCase.execute(input);
    await useCase.execute(input);

    expect(preferences.size()).toBe(1);
    const saved = await preferences.findByUserId(userId);
    expect(saved[0]?.enabled).toBe(false);
  });

  it('is idempotent: applying the same quiet hours twice yields a single row', async () => {
    const input = {
      userId,
      quietHours: {
        enabled: true,
        start: LocalTime.from('22:00'),
        end: LocalTime.from('08:00'),
        timezone: Timezone.from('Europe/Amsterdam'),
      },
    };

    await useCase.execute(input);
    await useCase.execute(input);

    expect(quietHours.size()).toBe(1);
  });

  it('updating one (type, channel) does not affect other overrides', async () => {
    await useCase.execute({
      userId,
      preferences: [
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
        },
        {
          notificationType: NotificationType.MarketingPush,
          channel: Channel.Push,
          enabled: true,
        },
      ],
    });

    await useCase.execute({
      userId,
      preferences: [
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: true,
        },
      ],
    });

    const saved = await preferences.findByUserId(userId);
    expect(saved).toHaveLength(2);
    const marketingEmail = saved.find(
      (p) => p.notificationType === NotificationType.MarketingEmail,
    );
    const marketingPush = saved.find(
      (p) => p.notificationType === NotificationType.MarketingPush,
    );
    expect(marketingEmail?.enabled).toBe(true);
    expect(marketingPush?.enabled).toBe(true);
  });

  it('accepts empty preferences array without touching the repo', async () => {
    await useCase.execute({ userId, preferences: [] });
    expect(preferences.size()).toBe(0);
  });

  it('accepts only quiet hours block without preferences', async () => {
    await useCase.execute({
      userId,
      quietHours: {
        enabled: true,
        start: LocalTime.from('22:00'),
        end: LocalTime.from('08:00'),
        timezone: Timezone.from('UTC'),
      },
    });

    expect(preferences.size()).toBe(0);
    expect(quietHours.size()).toBe(1);
  });
});
