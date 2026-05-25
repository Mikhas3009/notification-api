import { ApplicationError } from './application-error.js';

export interface ValidationIssue {
  readonly path: readonly (string | number)[];
  readonly message: string;
}

export class ValidationError extends ApplicationError {
  public readonly code = 'VALIDATION_ERROR';

  public constructor(
    message: string,
    public readonly issues: readonly ValidationIssue[] = [],
  ) {
    super(message);
  }
}
