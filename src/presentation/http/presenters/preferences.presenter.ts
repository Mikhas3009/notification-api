import type { GetUserPreferencesOutput } from '@application/dto/get-user-preferences.dto.js';

export interface PreferencesResponseBody {
  readonly userId: string;
  readonly preferences: ReadonlyArray<{
    readonly notificationType: string;
    readonly channel: string;
    readonly enabled: boolean;
    readonly source: string;
  }>;
  readonly quietHours: {
    readonly enabled: boolean;
    readonly start: string;
    readonly end: string;
    readonly timezone: string;
  } | null;
}

export const PreferencesPresenter = {
  toResponse(output: GetUserPreferencesOutput): PreferencesResponseBody {
    return {
      userId: output.userId,
      preferences: output.preferences.map((p) => ({
        notificationType: p.notificationType,
        channel: p.channel,
        enabled: p.enabled,
        source: p.source,
      })),
      quietHours: output.quietHours
        ? {
            enabled: output.quietHours.enabled,
            start: output.quietHours.start,
            end: output.quietHours.end,
            timezone: output.quietHours.timezone,
          }
        : null,
    };
  },
};
