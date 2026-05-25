import { describe, expect, it } from 'vitest';
import { LocalTime } from '@domain/notification-preferences/value-objects/local-time.js';
import { Timezone } from '@domain/notification-preferences/value-objects/timezone.js';
import { UserId } from '@domain/notification-preferences/value-objects/user-id.js';
import { EvaluationDateTime } from '@domain/notification-preferences/value-objects/evaluation-datetime.js';
import { InvalidLocalTimeError } from '@domain/notification-preferences/errors/invalid-local-time.error.js';
import { InvalidTimezoneError } from '@domain/notification-preferences/errors/invalid-timezone.error.js';
import { InvalidUserIdError } from '@domain/notification-preferences/errors/invalid-user-id.error.js';

describe('LocalTime', () => {
  it.each(['00:00', '09:30', '23:59'])('accepts %s', (value) => {
    expect(LocalTime.from(value)).toBe(value);
  });

  it.each(['', '24:00', '23:60', '7:00', 'abc', '12-30'])('rejects %s', (value) => {
    expect(() => LocalTime.from(value)).toThrow(InvalidLocalTimeError);
  });

  it('converts to minutes-of-day', () => {
    expect(LocalTime.toMinutes(LocalTime.from('00:00'))).toBe(0);
    expect(LocalTime.toMinutes(LocalTime.from('01:30'))).toBe(90);
    expect(LocalTime.toMinutes(LocalTime.from('23:59'))).toBe(23 * 60 + 59);
  });
});

describe('Timezone', () => {
  it.each(['UTC', 'Europe/Amsterdam', 'America/New_York', 'Asia/Tokyo'])(
    'accepts %s',
    (value) => {
      expect(Timezone.from(value)).toBe(value);
    },
  );

  it.each(['', 'Not/AZone', 'Mars/Olympus'])('rejects %s', (value) => {
    expect(() => Timezone.from(value)).toThrow(InvalidTimezoneError);
  });
});

describe('UserId', () => {
  it('trims surrounding whitespace', () => {
    expect(UserId.from('  user-1 ')).toBe('user-1');
  });

  it.each(['', '   '])('rejects %s', (value) => {
    expect(() => UserId.from(value)).toThrow(InvalidUserIdError);
  });
});

describe('EvaluationDateTime', () => {
  it('parses an ISO-8601 string', () => {
    const value = EvaluationDateTime.fromIso('2026-05-21T21:30:00Z');
    expect(value.toISOString()).toBe('2026-05-21T21:30:00.000Z');
  });

  it('rejects invalid strings', () => {
    expect(() => EvaluationDateTime.fromIso('not a date')).toThrow();
  });
});
