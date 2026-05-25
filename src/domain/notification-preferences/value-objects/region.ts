export const Region = {
  EU: 'EU',
  US: 'US',
  GLOBAL: 'GLOBAL',
} as const;

export type Region = (typeof Region)[keyof typeof Region];

const allValues: readonly Region[] = Object.values(Region);

export const REGIONS: readonly Region[] = allValues;

export function isRegion(value: unknown): value is Region {
  return typeof value === 'string' && (allValues as readonly string[]).includes(value);
}
