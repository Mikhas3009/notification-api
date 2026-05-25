import type { Clock } from '@application/ports/clock.port.js';

export class FakeClock implements Clock {
  public constructor(private current: Date) {}

  public now(): Date {
    return new Date(this.current.getTime());
  }

  public advanceTo(date: Date): void {
    this.current = new Date(date.getTime());
  }
}
