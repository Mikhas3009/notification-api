export const EvaluationReason = {
  Allowed: 'allowed',
  DisabledByUserPreference: 'disabled_by_user_preference',
  DisabledByDefaultPreference: 'disabled_by_default_preference',
  BlockedByGlobalPolicy: 'blocked_by_global_policy',
  BlockedByQuietHours: 'blocked_by_quiet_hours',
  InvalidRequest: 'invalid_request',
} as const;

export type EvaluationReason = (typeof EvaluationReason)[keyof typeof EvaluationReason];
