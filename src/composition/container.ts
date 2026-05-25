import type { FastifyInstance } from 'fastify';
import { LoggingEvaluateNotificationUseCase } from '@application/decorators/logging-evaluate-notification.decorator.js';
import { LoggingUpdateUserPreferencesUseCase } from '@application/decorators/logging-update-user-preferences.decorator.js';
import { MetricsEvaluateNotificationUseCase } from '@application/decorators/metrics-evaluate-notification.decorator.js';
import { TransactionalUpdateUserPreferencesUseCase } from '@application/decorators/transactional-update-user-preferences.decorator.js';
import { EvaluateNotificationUseCase } from '@application/use-cases/evaluate-notification.use-case.js';
import { GetUserPreferencesUseCase } from '@application/use-cases/get-user-preferences.use-case.js';
import { UpdateUserPreferencesUseCase } from '@application/use-cases/update-user-preferences.use-case.js';
import type { Logger } from '@application/ports/logger.port.js';
import type { Metrics } from '@application/ports/metrics.port.js';
import type { TransactionManager } from '@application/ports/transaction-manager.port.js';
import type { AppConfig } from '@infrastructure/config/app-config.js';
import { NoopMetrics } from '@infrastructure/metrics/noop-metrics.js';
import { PinoLogger } from '@infrastructure/logger/pino-logger.js';
import {
  createKyselyDatabase,
  type KyselyDatabaseHandle,
} from '@infrastructure/database/kysely-database.js';
import { KyselyTransactionManager } from '@infrastructure/database/kysely-transaction-manager.js';
import { PostgresDefaultPreferencesRepository } from '@infrastructure/database/repositories/default-preferences.repository.js';
import { PostgresGlobalPoliciesRepository } from '@infrastructure/database/repositories/global-policies.repository.js';
import { PostgresUserPreferencesRepository } from '@infrastructure/database/repositories/user-preferences.repository.js';
import { PostgresUserQuietHoursRepository } from '@infrastructure/database/repositories/user-quiet-hours.repository.js';
import { PostgresPreferenceStateReader } from '@infrastructure/database/repositories/postgres-preference-state-reader.js';
import { buildServer } from '@presentation/http/server.js';

export interface Container {
  readonly app: FastifyInstance;
  readonly logger: Logger;
  readonly close: () => Promise<void>;
}

export function buildContainer(config: AppConfig): Container {
  const logger: Logger = PinoLogger.create(config.logging);
  const metrics: Metrics = new NoopMetrics();

  const dbHandle: KyselyDatabaseHandle = createKyselyDatabase({
    connectionString: config.database.url,
    poolMax: config.database.poolMax,
  });

  const defaultsRepo = new PostgresDefaultPreferencesRepository(dbHandle.db);
  const userPrefsRepo = new PostgresUserPreferencesRepository(dbHandle.db);
  const policiesRepo = new PostgresGlobalPoliciesRepository(dbHandle.db);
  const quietHoursRepo = new PostgresUserQuietHoursRepository(dbHandle.db);
  const stateReader = new PostgresPreferenceStateReader(
    defaultsRepo,
    userPrefsRepo,
    policiesRepo,
    quietHoursRepo,
  );
  const transactions: TransactionManager = new KyselyTransactionManager(dbHandle.db);

  const getUserPreferencesCore = new GetUserPreferencesUseCase(
    defaultsRepo,
    userPrefsRepo,
    quietHoursRepo,
  );

  const updateUserPreferencesCore = new UpdateUserPreferencesUseCase(
    userPrefsRepo,
    quietHoursRepo,
  );
  const updateUserPreferences = new LoggingUpdateUserPreferencesUseCase(
    new TransactionalUpdateUserPreferencesUseCase(updateUserPreferencesCore, transactions),
    logger,
  );

  const evaluateNotificationCore = new EvaluateNotificationUseCase(stateReader);
  const evaluateNotification = new MetricsEvaluateNotificationUseCase(
    new LoggingEvaluateNotificationUseCase(evaluateNotificationCore, logger),
    metrics,
  );

  const app = buildServer({
    logger,
    useCases: {
      getUserPreferences: getUserPreferencesCore,
      updateUserPreferences,
      evaluateNotification,
    },
  });

  return {
    app,
    logger,
    async close() {
      await app.close();
      await dbHandle.close();
    },
  };
}
