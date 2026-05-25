import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { ApplicationError } from '@application/errors/application-error.js';
import { NotFoundError } from '@application/errors/not-found.error.js';
import { ValidationError } from '@application/errors/validation.error.js';
import { DomainError } from '@domain/notification-preferences/errors/domain-error.js';
import type { Logger } from '@application/ports/logger.port.js';

export interface ErrorBody {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details?: ReadonlyArray<{
      readonly path: readonly (string | number)[];
      readonly message: string;
    }>;
  };
}

export function buildErrorHandler(logger: Logger) {
  return function errorHandler(
    error: Error,
    request: FastifyRequest,
    reply: FastifyReply,
  ): void {
    if (error instanceof ZodError) {
      const body: ErrorBody = {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: error.issues.map((i) => ({ path: i.path, message: i.message })),
        },
      };
      void reply.status(400).send(body);
      return;
    }

    if (error instanceof ValidationError) {
      const body: ErrorBody = {
        error: {
          code: error.code,
          message: error.message,
          details: error.issues,
        },
      };
      void reply.status(400).send(body);
      return;
    }

    if (error instanceof DomainError) {
      const body: ErrorBody = {
        error: { code: error.code, message: error.message },
      };
      void reply.status(400).send(body);
      return;
    }

    if (error instanceof NotFoundError) {
      const body: ErrorBody = {
        error: { code: error.code, message: error.message },
      };
      void reply.status(404).send(body);
      return;
    }

    if (error instanceof ApplicationError) {
      const body: ErrorBody = {
        error: { code: error.code, message: error.message },
      };
      void reply.status(400).send(body);
      return;
    }

    logger.error(
      {
        err: { message: error.message, name: error.name, stack: error.stack },
        method: request.method,
        url: request.url,
      },
      'unhandled.error',
    );

    const body: ErrorBody = {
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    };
    void reply.status(500).send(body);
  };
}
