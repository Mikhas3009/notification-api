import { describe, expect, it } from 'vitest';
import { QuietHoursChecker } from '@domain/notification-preferences/services/quiet-hours-checker.js';
import { EvaluationDateTime } from '@domain/notification-preferences/value-objects/evaluation-datetime.js';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import type { QuietHours } from '@domain/notification-preferences/value-objects/quiet-hours.js';

function buildQuietHours(overrides: Partial<QuietHours> = {}): QuietHours {
  return {
    enabled: true,
    start: LocalTime.from('22:00'),
    end: LocalTime.from('08:00'),
    timezone: Timezone.from('Europe/Amsterdam'),
    ...overrides,
  };
}

describe('QuietHoursChecker', () => {
  it('returns false when quiet hours are disabled', () => {
    const quietHours = buildQuietHours({ enabled: false });
    const when = EvaluationDateTime.fromIso('2026-05-21T23:00:00Z');

    expect(QuietHoursChecker.contains(quietHours, when)).toBe(false);
  });

  it('detects a moment inside a window that does not cross midnight', () => {
    const quietHours = buildQuietHours({
      start: LocalTime.from('09:00'),
      end: LocalTime.from('17:00'),
      timezone: Timezone.from('UTC'),
    });
    const when = EvaluationDateTime.fromIso('2026-05-21T12:30:00Z');

    expect(QuietHoursChecker.contains(quietHours, when)).toBe(true);
  });

  it('detects a moment outside a window that does not cross midnight', () => {
    const quietHours = buildQuietHours({
      start: LocalTime.from('09:00'),
      end: LocalTime.from('17:00'),
      timezone: Timezone.from('UTC'),
    });
    const when = EvaluationDateTime.fromIso('2026-05-21T17:00:00Z');

    expect(QuietHoursChecker.contains(quietHours, when)).toBe(false);
  });

  it('detects a moment inside a window that crosses midnight (evening side)', () => {
    const quietHours = buildQuietHours();
    const when = EvaluationDateTime.fromIso('2026-05-21T20:30:00Z');

    expect(QuietHoursChecker.contains(quietHours, when)).toBe(true);
  });

  it('detects a moment inside a window that crosses midnight (morning side)', () => {
    const quietHours = buildQuietHours();
    const when = EvaluationDateTime.fromIso('2026-05-21T05:30:00Z');

    expect(QuietHoursChecker.contains(quietHours, when)).toBe(true);
  });

  it('returns false at the exact end boundary (end is exclusive)', () => {
    const quietHours = buildQuietHours({
      start: LocalTime.from('09:00'),
      end: LocalTime.from('17:00'),
      timezone: Timezone.from('UTC'),
    });
    const when = EvaluationDateTime.fromIso('2026-05-21T17:00:00Z');

    expect(QuietHoursChecker.contains(quietHours, when)).toBe(false);
  });

  it('returns true at the exact start boundary (start is inclusive)', () => {
    const quietHours = buildQuietHours({
      start: LocalTime.from('09:00'),
      end: LocalTime.from('17:00'),
      timezone: Timezone.from('UTC'),
    });
    const when = EvaluationDateTime.fromIso('2026-05-21T09:00:00Z');

    expect(QuietHoursChecker.contains(quietHours, when)).toBe(true);
  });

  it('respects the user timezone — same UTC instant evaluates differently in NY and Tokyo', () => {
    const inNewYork = buildQuietHours({
      start: LocalTime.from('22:00'),
      end: LocalTime.from('08:00'),
      timezone: Timezone.from('America/New_York'),
    });
    const inTokyo = buildQuietHours({
      start: LocalTime.from('22:00'),
      end: LocalTime.from('08:00'),
      timezone: Timezone.from('Asia/Tokyo'),
    });
    const when = EvaluationDateTime.fromIso('2026-05-21T15:00:00Z');

    expect(QuietHoursChecker.contains(inNewYork, when)).toBe(false);
    expect(QuietHoursChecker.contains(inTokyo, when)).toBe(true);
  });

  it('treats a zero-length window (start == end) as never active', () => {
    const quietHours = buildQuietHours({
      start: LocalTime.from('10:00'),
      end: LocalTime.from('10:00'),
      timezone: Timezone.from('UTC'),
    });
    const when = EvaluationDateTime.fromIso('2026-05-21T10:00:00Z');

    expect(QuietHoursChecker.contains(quietHours, when)).toBe(false);
  });
});
