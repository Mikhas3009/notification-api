import type { EvaluationReason } from './evaluation-reason.js';

export const Decision = {
  Allow: 'allow',
  Deny: 'deny',
} as const;

export type Decision = (typeof Decision)[keyof typeof Decision];

export interface EvaluationDecision {
  readonly decision: Decision;
  readonly reason: EvaluationReason;
}

export const EvaluationDecision = {
  allow(reason: EvaluationReason): EvaluationDecision {
    return { decision: Decision.Allow, reason };
  },
  deny(reason: EvaluationReason): EvaluationDecision {
    return { decision: Decision.Deny, reason };
  },
};
