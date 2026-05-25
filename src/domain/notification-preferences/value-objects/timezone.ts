import { InvalidTimezoneError } from '../errors/invalid-timezone.error.js';

declare const timezoneBrand: unique symbol;

export type Timezone = string & { readonly [timezoneBrand]: true };

export const Timezone = {
  from(value: string): Timezone {
    if (typeof value !== 'string' || value.length === 0) {
      throw new InvalidTimezoneError(value);
    }
    if (!isValidIanaTimezone(value)) {
      throw new InvalidTimezoneError(value);
    }
    return value as Timezone;
  },
};

function isValidIanaTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
