import { InvalidLocalTimeError } from '../errors/invalid-local-time.error.js';

declare const localTimeBrand: unique symbol;

const LOCAL_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export type LocalTime = string & { readonly [localTimeBrand]: true };

export const LocalTime = {
  from(value: string): LocalTime {
    if (typeof value !== 'string' || !LOCAL_TIME_PATTERN.test(value)) {
      throw new InvalidLocalTimeError(value);
    }
    return value as LocalTime;
  },

  toMinutes(value: LocalTime): number {
    const [hours, minutes] = value.split(':').map(Number) as [number, number];
    return hours * 60 + minutes;
  },
};
