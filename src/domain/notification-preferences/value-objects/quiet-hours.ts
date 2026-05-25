import type { LocalTime } from './local-time.js';
import type { Timezone } from './timezone.js';

export interface QuietHours {
  readonly enabled: boolean;
  readonly start: LocalTime;
  readonly end: LocalTime;
  readonly timezone: Timezone;
}

export function quietHoursEqual(a: QuietHours, b: QuietHours): boolean {
  return (
    a.enabled === b.enabled &&
    a.start === b.start &&
    a.end === b.end &&
    a.timezone === b.timezone
  );
}
