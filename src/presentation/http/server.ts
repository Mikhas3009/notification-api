import Fastify, { type FastifyInstance } from 'fastify';
import type { UseCase } from '@application/use-cases/use-case.js';
import type {
  EvaluateNotificationInput,
  EvaluateNotificationOutput,
} from '@application/dto/evaluate-notification.dto.js';
import type {
  GetUserPreferencesInput,
  GetUserPreferencesOutput,
} from '@application/dto/get-user-preferences.dto.js';
import type { UpdateUserPreferencesInput } from '@application/dto/update-user-preferences.dto.js';
import type { Logger } from '@application/ports/logger.port.js';
import { buildErrorHandler } from './error-mapper.js';
import { preferencesRoutes } from './routes/preferences.routes.js';
import { evaluateRoutes } from './routes/evaluate.routes.js';

export interface ServerDeps {
  readonly logger: Logger;
  readonly useCases: {
    readonly getUserPreferences: UseCase<GetUserPreferencesInput, GetUserPreferencesOutput>;
    readonly updateUserPreferences: UseCase<UpdateUserPreferencesInput, void>;
    readonly evaluateNotification: UseCase<EvaluateNotificationInput, EvaluateNotificationOutput>;
  };
}

export function buildServer(deps: ServerDeps): FastifyInstance {
  const app = Fastify({
    logger: false,
    disableRequestLogging: true,
  });

  app.setErrorHandler(buildErrorHandler(deps.logger));

  app.get('/health', async () => ({ status: 'ok' }));

  void app.register(
    preferencesRoutes({
      getUserPreferences: deps.useCases.getUserPreferences,
      updateUserPreferences: deps.useCases.updateUserPreferences,
    }),
  );

  void app.register(
    evaluateRoutes({
      evaluateNotification: deps.useCases.evaluateNotification,
    }),
  );

  return app;
}
