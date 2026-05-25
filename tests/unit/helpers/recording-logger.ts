import type { LogFields, Logger } from '@application/ports/logger.port.js';

export interface LogEntry {
  readonly level: 'debug' | 'info' | 'warn' | 'error';
  readonly fields: LogFields;
  readonly message: string;
}

export class RecordingLogger implements Logger {
  public readonly entries: LogEntry[] = [];

  public debug(fields: LogFields, message: string): void {
    this.entries.push({ level: 'debug', fields, message });
  }
  public info(fields: LogFields, message: string): void {
    this.entries.push({ level: 'info', fields, message });
  }
  public warn(fields: LogFields, message: string): void {
    this.entries.push({ level: 'warn', fields, message });
  }
  public error(fields: LogFields, message: string): void {
    this.entries.push({ level: 'error', fields, message });
  }

  public clear(): void {
    this.entries.length = 0;
  }
}
