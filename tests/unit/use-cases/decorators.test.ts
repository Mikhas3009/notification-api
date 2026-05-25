import { beforeEach, describe, expect, it } from 'vitest';
import { LoggingEvaluateNotificationUseCase } from '@application/decorators/logging-evaluate-notification.decorator.js';
import { LoggingUpdateUserPreferencesUseCase } from '@application/decorators/logging-update-user-preferences.decorator.js';
import { MetricsEvaluateNotificationUseCase } from '@application/decorators/metrics-evaluate-notification.decorator.js';
import { TransactionalUpdateUserPreferencesUseCase } from '@application/decorators/transactional-update-user-preferences.decorator.js';
import { EvaluateNotificationUseCase } from '@application/use-cases/evaluate-notification.use-case.js';
import { UpdateUserPreferencesUseCase } from '@application/use-cases/update-user-preferences.use-case.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { EvaluationDateTime } from '@domain/notification-preferences/value-objects/evaluation-datetime.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { Region } from '@domain/notification-preferences/value-objects/region.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { Decision } from '@domain/notification-preferences/types/evaluation-decision.js';
import {
  InMemoryDefaultPreferencesRepository,
  InMemoryGlobalPoliciesRepository,
  InMemoryUserPreferencesRepository,
  InMemoryUserQuietHoursRepository,
} from '../helpers/in-memory-repositories.js';
import { InMemoryPreferenceStateReader } from '../helpers/in-memory-preference-state-reader.js';
import { RecordingLogger } from '../helpers/recording-logger.js';
import { RecordingMetrics } from '../helpers/recording-metrics.js';
import { FakeTransactionManager } from '../helpers/fake-transaction-manager.js';

const userId = UserId.from('user-1');

describe('LoggingEvaluateNotificationUseCase', () => {
  it('records a structured log entry around the inner use case', async () => {
    const defaults = new InMemoryDefaultPreferencesRepository([
      {
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: true,
      },
    ]);
    const reader = new InMemoryPreferenceStateReader(
      defaults,
      new InMemoryUserPreferencesRepository(),
      new InMemoryGlobalPoliciesRepository(),
      new InMemoryUserQuietHoursRepository(),
    );
    const inner = new EvaluateNotificationUseCase(reader);
    const logger = new RecordingLogger();
    const decorated = new LoggingEvaluateNotificationUseCase(inner, logger);

    const result = await decorated.execute({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      region: Region.US,
      datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
    });

    expect(result.decision).toBe(Decision.Allow);
    expect(logger.entries).toHaveLength(1);
    expect(logger.entries[0]?.level).toBe('info');
    expect(logger.entries[0]?.message).toBe('notification.evaluate');
    expect(logger.entries[0]?.fields).toMatchObject({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      region: Region.US,
      decision: Decision.Allow,
    });
  });
});

describe('LoggingUpdateUserPreferencesUseCase', () => {
  it('records preference count and quiet hours change', async () => {
    const inner = new UpdateUserPreferencesUseCase(
      new InMemoryUserPreferencesRepository(),
      new InMemoryUserQuietHoursRepository(),
    );
    const logger = new RecordingLogger();
    const decorated = new LoggingUpdateUserPreferencesUseCase(inner, logger);

    await decorated.execute({
      userId,
      preferences: [
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
        },
      ],
    });

    expect(logger.entries).toHaveLength(1);
    expect(logger.entries[0]?.fields).toMatchObject({
      userId,
      preferenceCount: 1,
      quietHoursUpdated: false,
    });
  });
});

describe('MetricsEvaluateNotificationUseCase', () => {
  it('increments counter labeled by decision and reason', async () => {
    const defaults = new InMemoryDefaultPreferencesRepository([
      {
        notificationType: NotificationType.MarketingEmail,
        channel: Channel.Email,
        enabled: false,
      },
    ]);
    const reader = new InMemoryPreferenceStateReader(
      defaults,
      new InMemoryUserPreferencesRepository(),
      new InMemoryGlobalPoliciesRepository(),
      new InMemoryUserQuietHoursRepository(),
    );
    const inner = new EvaluateNotificationUseCase(reader);
    const metrics = new RecordingMetrics();
    const decorated = new MetricsEvaluateNotificationUseCase(inner, metrics);

    await decorated.execute({
      userId,
      notificationType: NotificationType.MarketingEmail,
      channel: Channel.Email,
      region: Region.US,
      datetime: EvaluationDateTime.fromIso('2026-05-21T12:00:00Z'),
    });

    expect(metrics.increments).toHaveLength(1);
    expect(metrics.increments[0]?.name).toBe('notification_evaluate_total');
    expect(metrics.increments[0]?.labels).toMatchObject({ decision: Decision.Deny });
  });
});

describe('TransactionalUpdateUserPreferencesUseCase', () => {
  let inner: UpdateUserPreferencesUseCase;
  let preferences: InMemoryUserPreferencesRepository;
  let transactions: FakeTransactionManager;

  beforeEach(() => {
    preferences = new InMemoryUserPreferencesRepository();
    inner = new UpdateUserPreferencesUseCase(
      preferences,
      new InMemoryUserQuietHoursRepository(),
    );
    transactions = new FakeTransactionManager();
  });

  it('wraps the inner call in a transaction', async () => {
    const decorated = new TransactionalUpdateUserPreferencesUseCase(inner, transactions);

    await decorated.execute({
      userId,
      preferences: [
        {
          notificationType: NotificationType.MarketingEmail,
          channel: Channel.Email,
          enabled: false,
        },
      ],
    });

    expect(transactions.calls).toBe(1);
    expect(preferences.size()).toBe(1);
  });
});
