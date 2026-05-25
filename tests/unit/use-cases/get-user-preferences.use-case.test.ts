import { beforeEach, describe, expect, it } from 'vitest';
import { GetUserPreferencesUseCase } from '@application/use-cases/get-user-preferences.use-case.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { PreferenceSource } from '@domain/notification-preferences/entities/notification-preference.js';
import {
  InMemoryDefaultPreferencesRepository,
  InMemoryUserPreferencesRepository,
  InMemoryUserQuietHoursRepository,
} from '../helpers/in-memory-repositories.js';

describe('GetUserPreferencesUseCase', () => {
  let defaults: InMemoryDefaultPreferencesRepository;
  let overrides: InMemoryUserPreferencesRepository;
  let quietHours: InMemoryUserQuietHoursRepository;
  let useCase: GetUserPreferencesUseCase;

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
    ]);
    overrides = new InMemoryUserPreferencesRepository();
    quietHours = new InMemoryUserQuietHoursRepository();
    useCase = new GetUserPreferencesUseCase(defaults, overrides, quietHours);
  });

  it('returns defaults for a brand new user', async () => {
    const result = await useCase.execute({ userId });

    expect(result.userId).toBe(userId);
    expect(result.quietHours).toBeNull();
    expect(result.preferences).toHaveLength(2);

    const transactional = result.preferences.find(
      (p) => p.notificationType === NotificationType.TransactionalEmail,
    );
    expect(transactional).toEqual({
      notificationType: NotificationType.TransactionalEmail,
      channel: Channel.Email,
      enabled: true,
      source: PreferenceSource.Default,
    });

    const marketing = result.preferences.find(
      (p) => p.notificationType === NotificationType.MarketingEmail,
    );
    expect(marketing?.enabled).toBe(false);
    expect(marketing?.source).toBe(PreferenceSource.Default);
  });

  it('marks effective preference as user_override when an override exists', async () => {
    await overrides.upsertMany([
      {
        userId,
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: true,
      },
    ]);

    const result = await useCase.execute({ userId });

    const marketing = result.preferences.find(
      (p) => p.notificationType === NotificationType.MarketingEmail,
    );
    expect(marketing?.enabled).toBe(true);
    expect(marketing?.source).toBe(PreferenceSource.UserOverride);
  });

  it('returns quiet hours when set', async () => {
    const userQuietHours = {
      enabled: true,
      start: LocalTime.from('22:00'),
      end: LocalTime.from('08:00'),
      timezone: Timezone.from('Europe/Amsterdam'),
    };
    await quietHours.upsert({ userId, quietHours: userQuietHours });

    const result = await useCase.execute({ userId });
    expect(result.quietHours).toEqual(userQuietHours);
  });
});
