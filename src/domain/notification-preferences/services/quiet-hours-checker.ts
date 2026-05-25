import { DateTime } from 'luxon';
import type { EvaluationDateTime } from '../value-objects/evaluation-datetime.js';
import { LocalTime } from '../value-objects/local-time.js';
import type { QuietHours } from '../value-objects/quiet-hours.js';

export const QuietHoursChecker = {
  contains(quietHours: QuietHours, when: EvaluationDateTime): boolean {
    if (!quietHours.enabled) {
      return false;
    }

    const startMinutes = LocalTime.toMinutes(quietHours.start);
    const endMinutes = LocalTime.toMinutes(quietHours.end);

    if (startMinutes === endMinutes) {
      return false;
    }

    const localMinutes = minutesOfDayIn(when, quietHours.timezone);

    if (startMinutes < endMinutes) {
      return localMinutes >= startMinutes && localMinutes < endMinutes;
    }

    return localMinutes >= startMinutes || localMinutes < endMinutes;
  },
};

function minutesOfDayIn(when: Date, timezone: string): number {
  const local = DateTime.fromJSDate(when, { zone: timezone });
  if (!local.isValid) {
    return 0;
  }
  return local.hour * 60 + local.minute;
}
