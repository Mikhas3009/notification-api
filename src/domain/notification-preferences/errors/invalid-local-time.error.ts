import { DomainError } from './domain-error.js';

export class InvalidLocalTimeError extends DomainError {
  public readonly code = 'INVALID_LOCAL_TIME';

  public constructor(public readonly value: string) {
    super(`Invalid local time, expected HH:mm in 00:00..23:59 range: "${value}"`);
  }
}
