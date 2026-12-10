import type { NextFunction, Request, Response } from 'express';
import type { ApiErrorResponse } from '@briefly/shared';
import { logOperation } from '../utils/logger.js';

export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction,
): void {
  // Handle Express JSON body-parser errors safely
  if (err && typeof err === 'object' && 'type' in err) {
    const bodyErr = err as { type?: string; status?: number };
    if (bodyErr.type === 'entity.too.large') {
      res.status(413).json({
        status: 413,
        error: 'PAYLOAD_TOO_LARGE',
        message: 'Submitted text exceeds the maximum allowed request size.',
      });
      return;
    }
    if (bodyErr.type === 'entity.parse.failed') {
      res.status(400).json({
        status: 400,
        error: 'MALFORMED_JSON',
        message: 'Request body contains malformed JSON.',
      });
      return;
    }
  }

  if (err instanceof AppError) {
    res.status(err.status).json({
      status: err.status,
      error: err.code,
      message: err.message,
    });
    return;
  }

  // Never expose internal error messages, credentials, or stack traces
  logOperation({
    event: 'unhandled_server_error',
    status: 500,
    durationMs: 0,
    errorCode: 'INTERNAL_ERROR',
  });

  res.status(500).json({
    status: 500,
    error: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred while processing your request.',
  });
}
