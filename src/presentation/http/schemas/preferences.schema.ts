import { z } from 'zod';
import { NOTIFICATION_TYPES } from '@domain/notification-preferences/value-objects/notification-type.js';
import { CHANNELS } from '@domain/notification-preferences/value-objects/channel.js';

const notificationTypeSchema = z.enum(
  NOTIFICATION_TYPES as readonly [string, ...string[]],
);
const channelSchema = z.enum(CHANNELS as readonly [string, ...string[]]);
const localTimeSchema = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid HH:mm');

const quietHoursSchema = z.object({
  enabled: z.boolean(),
  start: localTimeSchema,
  end: localTimeSchema,
  timezone: z.string().min(1),
});

const preferenceUpdateSchema = z.object({
  notificationType: notificationTypeSchema,
  channel: channelSchema,
  enabled: z.boolean(),
});

export const updatePreferencesBodySchema = z
  .object({
    preferences: z.array(preferenceUpdateSchema).optional(),
    quietHours: quietHoursSchema.optional(),
  })
  .refine(
    (body) => Boolean(body.preferences && body.preferences.length > 0) || body.quietHours !== undefined,
    { message: 'Either "preferences" or "quietHours" must be provided' },
  );

export const userIdParamsSchema = z.object({
  id: z.string().min(1),
});

export type UpdatePreferencesBody = z.infer<typeof updatePreferencesBodySchema>;
export type UserIdParams = z.infer<typeof userIdParamsSchema>;
