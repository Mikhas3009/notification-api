import { ApplicationError } from './application-error.js';

export class NotFoundError extends ApplicationError {
  public readonly code = 'NOT_FOUND';

  public constructor(
    public readonly resource: string,
    public readonly identifier: string,
  ) {
    super(`${resource} not found: "${identifier}"`);
  }
}
