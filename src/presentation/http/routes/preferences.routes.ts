import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { UseCase } from '@application/use-cases/use-case.js';
import type {
  GetUserPreferencesInput,
  GetUserPreferencesOutput,
} from '@application/dto/get-user-preferences.dto.js';
import type {
  PreferenceUpdate,
  UpdateUserPreferencesInput,
} from '@application/dto/update-user-preferences.dto.js';
import { Channel } from '@domain/notification-preferences/value-objects/channel.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { NotificationType } from '@domain/notification-preferences/value-objects/notification-type.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import type { QuietHours } from '@domain/notification-preferences/value-objects/quiet-hours.js';
import { PreferencesPresenter } from '../presenters/preferences.presenter.js';
import {
  updatePreferencesBodySchema,
  userIdParamsSchema,
} from '../schemas/preferences.schema.js';

export interface PreferencesRouteDeps {
  readonly getUserPreferences: UseCase<GetUserPreferencesInput, GetUserPreferencesOutput>;
  readonly updateUserPreferences: UseCase<UpdateUserPreferencesInput, void>;
}

export function preferencesRoutes(deps: PreferencesRouteDeps): FastifyPluginAsync {
  return async (app: FastifyInstance) => {
    app.get('/users/:id/preferences', async (request, reply) => {
      const params = userIdParamsSchema.parse(request.params);
      const output = await deps.getUserPreferences.execute({
        userId: UserId.from(params.id),
      });
      await reply.status(200).send(PreferencesPresenter.toResponse(output));
    });

    app.post('/users/:id/preferences', async (request, reply) => {
      const params = userIdParamsSchema.parse(request.params);
      const body = updatePreferencesBodySchema.parse(request.body);

      const preferences: PreferenceUpdate[] | undefined = body.preferences?.map((p) => ({
        notificationType: p.notificationType as NotificationType,
        channel: p.channel as Channel,
        enabled: p.enabled,
      }));

      const quietHours: QuietHours | undefined = body.quietHours
        ? {
            enabled: body.quietHours.enabled,
            start: LocalTime.from(body.quietHours.start),
            end: LocalTime.from(body.quietHours.end),
            timezone: Timezone.from(body.quietHours.timezone),
          }
        : undefined;

      const input: UpdateUserPreferencesInput = {
        userId: UserId.from(params.id),
        ...(preferences ? { preferences } : {}),
        ...(quietHours ? { quietHours } : {}),
      };

      await deps.updateUserPreferences.execute(input);
      await reply.status(204).send();
    });
  };
}
