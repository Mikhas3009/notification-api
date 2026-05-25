import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { UseCase } from '@application/use-cases/use-case.js';
import type {
  EvaluateNotificationInput,
  EvaluateNotificationOutput,
} from '@application/dto/evaluate-notification.dto.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { EvaluationDateTime } from '@domain/notification-preferences/value-objects/evaluation-datetime.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { Region } from '@domain/notification-preferences/value-objects/region.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { EvaluatePresenter } from '../presenters/evaluate.presenter.js';
import { evaluateBodySchema } from '../schemas/evaluate.schema.js';

export interface EvaluateRouteDeps {
  readonly evaluateNotification: UseCase<EvaluateNotificationInput, EvaluateNotificationOutput>;
}

export function evaluateRoutes(deps: EvaluateRouteDeps): FastifyPluginAsync {
  return async (app: FastifyInstance) => {
    app.post('/evaluate', async (request, reply) => {
      const body = evaluateBodySchema.parse(request.body);

      const input: EvaluateNotificationInput = {
        userId: UserId.from(body.userId),
        notificationType: body.notificationType as NotificationType,
        channel: body.channel as Channel,
        region: body.region as Region,
        datetime: EvaluationDateTime.fromIso(body.datetime),
      };

      const output = await deps.evaluateNotification.execute(input);
      await reply.status(200).send(EvaluatePresenter.toResponse(output));
    });
  };
}
