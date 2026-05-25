import type { GlobalPolicy } from '../entities/global-policy.js';
import { NotificationPreference, PreferenceSource } from '../entities/notification-preference.js';
import { EvaluationDecision } from '../types/evaluation-decision.js';
import { EvaluationReason } from '../types/evaluation-reason.js';
import type { Channel } from '../value-objects/channel.js';
import type { EvaluationDateTime } from '../value-objects/evaluation-datetime.js';
import { NotificationType, isTransactional } from '../value-objects/notification-type.js';
import type { QuietHours } from '../value-objects/quiet-hours.js';
import type { Region } from '../value-objects/region.js';
import { QuietHoursChecker } from './quiet-hours-checker.js';

export interface EvaluationRequest {
  readonly notificationType: NotificationType;
  readonly channel: Channel;
  readonly region: Region;
  readonly datetime: EvaluationDateTime;
}

export interface EvaluationContext {
  readonly globalPolicy: GlobalPolicy | null;
  readonly preference: NotificationPreference | null;
  readonly quietHours: QuietHours | null;
}

export const NotificationEvaluator = {
  evaluate(request: EvaluationRequest, context: EvaluationContext): EvaluationDecision {
    if (context.globalPolicy && !context.globalPolicy.allowed) {
      return EvaluationDecision.deny(EvaluationReason.BlockedByGlobalPolicy);
    }

    if (context.preference && !context.preference.enabled) {
      return EvaluationDecision.deny(
        context.preference.source === PreferenceSource.UserOverride
          ? EvaluationReason.DisabledByUserPreference
          : EvaluationReason.DisabledByDefaultPreference,
      );
    }

    if (
      context.quietHours &&
      !isTransactional(request.notificationType) &&
      QuietHoursChecker.contains(context.quietHours, request.datetime)
    ) {
      return EvaluationDecision.deny(EvaluationReason.BlockedByQuietHours);
    }

    return EvaluationDecision.allow(EvaluationReason.Allowed);
  },
};
