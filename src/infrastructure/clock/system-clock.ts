import type { Clock } from '@application/ports/clock.port.js';

export class SystemClock implements Clock {
  public now(): Date {
    return new Date();
  }
}
