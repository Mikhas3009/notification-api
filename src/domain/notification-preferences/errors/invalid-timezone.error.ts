import { DomainError } from './domain-error.js';

export class InvalidTimezoneError extends DomainError {
  public readonly code = 'INVALID_TIMEZONE';

  public constructor(public readonly value: string) {
    super(`Invalid IANA timezone: "${value}"`);
  }
}
