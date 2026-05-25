import { DomainError } from './domain-error.js';

export class InvalidUserIdError extends DomainError {
  public readonly code = 'INVALID_USER_ID';

  public constructor() {
    super('User id must be a non-empty string');
  }
}
