import type { FastifyInstance } from 'fastify';
import type { Logger } from '@application/ports/logger.port.js';
import { LoggingEvaluateNotificationUseCase } from '@application/decorators/logging-evaluate-notification.decorator.js';
import { LoggingUpdateUserPreferencesUseCase } from '@application/decorators/logging-update-user-preferences.decorator.js';
import { MetricsEvaluateNotificationUseCase } from '@application/decorators/metrics-evaluate-notification.decorator.js';
import { TransactionalUpdateUserPreferencesUseCase } from '@application/decorators/transactional-update-user-preferences.decorator.js';
import { EvaluateNotificationUseCase } from '@application/use-cases/evaluate-notification.use-case.js';
import { GetUserPreferencesUseCase } from '@application/use-cases/get-user-preferences.use-case.js';
import { UpdateUserPreferencesUseCase } from '@application/use-cases/update-user-preferences.use-case.js';
import { NoopMetrics } from '@infrastructure/metrics/noop-metrics.js';
import type { KyselyDatabaseHandle } from '@infrastructure/database/kysely-database.js';
import { KyselyTransactionManager } from '@infrastructure/database/kysely-transaction-manager.js';
import { PostgresDefaultPreferencesRepository } from '@infrastructure/database/repositories/default-preferences.repository.js';
import { PostgresGlobalPoliciesRepository } from '@infrastructure/database/repositories/global-policies.repository.js';
import { PostgresUserPreferencesRepository } from '@infrastructure/database/repositories/user-preferences.repository.js';
import { PostgresUserQuietHoursRepository } from '@infrastructure/database/repositories/user-quiet-hours.repository.js';
import { PostgresPreferenceStateReader } from '@infrastructure/database/repositories/postgres-preference-state-reader.js';
import { buildServer } from '@presentation/http/server.js';

class SilentLogger implements Logger {
  public debug(): void {}
  public info(): void {}
  public warn(): void {}
  public error(): void {}
}

export interface TestServer {
  readonly app: FastifyInstance;
}

export function buildTestServer(handle: KyselyDatabaseHandle): TestServer {
  const logger = new SilentLogger();
  const metrics = new NoopMetrics();

  const defaultsRepo = new PostgresDefaultPreferencesRepository(handle.db);
  const userPrefsRepo = new PostgresUserPreferencesRepository(handle.db);
  const policiesRepo = new PostgresGlobalPoliciesRepository(handle.db);
  const quietHoursRepo = new PostgresUserQuietHoursRepository(handle.db);
  const stateReader = new PostgresPreferenceStateReader(
    defaultsRepo,
    userPrefsRepo,
    policiesRepo,
    quietHoursRepo,
  );
  const transactions = new KyselyTransactionManager(handle.db);

  const getUserPreferences = new GetUserPreferencesUseCase(
    defaultsRepo,
    userPrefsRepo,
    quietHoursRepo,
  );

  const updateUserPreferences = new LoggingUpdateUserPreferencesUseCase(
    new TransactionalUpdateUserPreferencesUseCase(
      new UpdateUserPreferencesUseCase(userPrefsRepo, quietHoursRepo),
      transactions,
    ),
    logger,
  );

  const evaluateNotification = new MetricsEvaluateNotificationUseCase(
    new LoggingEvaluateNotificationUseCase(new EvaluateNotificationUseCase(stateReader), logger),
    metrics,
  );

  const app = buildServer({
    logger,
    useCases: { getUserPreferences, updateUserPreferences, evaluateNotification },
  });

  return { app };
}
