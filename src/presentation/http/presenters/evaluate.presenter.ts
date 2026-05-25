import type { EvaluateNotificationOutput } from '@application/dto/evaluate-notification.dto.js';

export interface EvaluateResponseBody {
  readonly decision: string;
  readonly reason: string;
}

export const EvaluatePresenter = {
  toResponse(output: EvaluateNotificationOutput): EvaluateResponseBody {
    return {
      decision: output.decision,
      reason: output.reason,
    };
  },
};
