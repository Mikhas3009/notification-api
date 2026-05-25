import { DomainError } from '../errors/domain-error.js';

export class InvalidEvaluationDateTimeError extends DomainError {
  public readonly code = 'INVALID_EVALUATION_DATETIME';

  public constructor(public readonly value: string) {
    super(`Invalid evaluation datetime, expected ISO-8601 string: "${value}"`);
  }
}

declare const evaluationDateTimeBrand: unique symbol;

export type EvaluationDateTime = Date & { readonly [evaluationDateTimeBrand]: true };

export const EvaluationDateTime = {
  fromIso(value: string): EvaluationDateTime {
    if (typeof value !== 'string' || value.length === 0) {
      throw new InvalidEvaluationDateTimeError(value);
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new InvalidEvaluationDateTimeError(value);
    }
    return parsed as EvaluationDateTime;
  },

  fromDate(date: Date): EvaluationDateTime {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      throw new InvalidEvaluationDateTimeError(String(date));
    }
    return new Date(date.getTime()) as EvaluationDateTime;
  },
};
