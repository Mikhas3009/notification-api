import { z } from 'zod';
import { NOTIFICATION_TYPES } from '@domain/notification-preferences/value-objects/notification-type.js';
import { CHANNELS } from '@domain/notification-preferences/value-objects/channel.js';
import { REGIONS } from '@domain/notification-preferences/value-objects/region.js';

const notificationTypeSchema = z.enum(
  NOTIFICATION_TYPES as readonly [string, ...string[]],
);
const channelSchema = z.enum(CHANNELS as readonly [string, ...string[]]);
const regionSchema = z.enum(REGIONS as readonly [string, ...string[]]);

export const evaluateBodySchema = z.object({
  userId: z.string().min(1),
  notificationType: notificationTypeSchema,
  channel: channelSchema,
  region: regionSchema,
  datetime: z.string().min(1),
});

export type EvaluateBody = z.infer<typeof evaluateBodySchema>;
