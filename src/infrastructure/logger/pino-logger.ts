import pino, { type Logger as PinoLoggerInstance } from 'pino';
import type { LogFields, Logger } from '@application/ports/logger.port.js';
import type { AppConfig } from '../config/app-config.js';

export class PinoLogger implements Logger {
  private constructor(private readonly logger: PinoLoggerInstance) {}

  public static create(config: AppConfig['logging']): PinoLogger {
    const instance = pino({
      level: config.level,
      ...(config.pretty
        ? {
            transport: {
              target: 'pino-pretty',
              options: { translateTime: 'SYS:standard' },
            },
          }
        : {}),
    });
    return new PinoLogger(instance);
  }

  public debug(fields: LogFields, message: string): void {
    this.logger.debug(fields, message);
  }
  public info(fields: LogFields, message: string): void {
    this.logger.info(fields, message);
  }
  public warn(fields: LogFields, message: string): void {
    this.logger.warn(fields, message);
  }
  public error(fields: LogFields, message: string): void {
    this.logger.error(fields, message);
  }
}
