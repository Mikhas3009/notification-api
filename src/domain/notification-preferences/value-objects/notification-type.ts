export const NotificationType = {
  TransactionalEmail: 'transactional_email',
  MarketingEmail: 'marketing_email',
  MarketingSms: 'marketing_sms',
  MarketingPush: 'marketing_push',
} as const;

export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

const allValues: readonly NotificationType[] = Object.values(NotificationType);

export const NOTIFICATION_TYPES: readonly NotificationType[] = allValues;

export function isNotificationType(value: unknown): value is NotificationType {
  return typeof value === 'string' && (allValues as readonly string[]).includes(value);
}

const transactional = new Set<NotificationType>([NotificationType.TransactionalEmail]);

export function isTransactional(type: NotificationType): boolean {
  return transactional.has(type);
}
