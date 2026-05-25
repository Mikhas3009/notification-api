export const Channel = {
  Email: 'email',
  Sms: 'sms',
  Push: 'push',
  Messenger: 'messenger',
} as const;

export type Channel = (typeof Channel)[keyof typeof Channel];

const allValues: readonly Channel[] = Object.values(Channel);

export const CHANNELS: readonly Channel[] = allValues;

export function isChannel(value: unknown): value is Channel {
  return typeof value === 'string' && (allValues as readonly string[]).includes(value);
}
