import type { NextFunction, Request, Response } from 'express';
import {
  INPUT_LIMITS,
  SUMMARY_FORMATS,
  SUMMARY_LENGTHS,
  type ApiErrorResponse,
  type SummaryFormat,
  type SummaryLength,
} from '@briefly/shared';
import { countWords } from '../utils/textUtils.js';

export interface ValidatedSummarizeBody {
  text: string;
  length: SummaryLength;
  format: SummaryFormat;
  inputWordCount: number;
}

declare module 'express-serve-static-core' {
  interface Request {
    validatedSummarize?: ValidatedSummarizeBody;
  }
}

function sendValidationError(
  res: Response<ApiErrorResponse>,
  status: number,
  error: string,
  message: string,
): void {
  res.status(status).json({ status, error, message });
}

export function validateSummarizeRequest(
  req: Request,
  res: Response<ApiErrorResponse>,
  next: NextFunction,
): void {
  const body = req.body as Record<string, unknown> | null | undefined;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendValidationError(
      res,
      400,
      'INVALID_REQUEST_BODY',
      'Request body must be a JSON object with text, length, and format.',
    );
    return;
  }

  const { text, length, format } = body;

  if (typeof text !== 'string') {
    sendValidationError(
      res,
      400,
      'INVALID_TEXT',
      'The "text" field is required and must be a string.',
    );
    return;
  }

  const trimmed = text.trim();
  if (trimmed.length < INPUT_LIMITS.MIN_CHARS) {
    sendValidationError(
      res,
      400,
      'EMPTY_TEXT',
      'Please enter or paste some text to summarize.',
    );
    return;
  }

  if (
    typeof length !== 'string' ||
    !(SUMMARY_LENGTHS as readonly string[]).includes(length)
  ) {
    sendValidationError(
      res,
      400,
      'INVALID_LENGTH',
      `The "length" field must be one of: ${SUMMARY_LENGTHS.join(', ')}.`,
    );
    return;
  }

  if (
    typeof format !== 'string' ||
    !(SUMMARY_FORMATS as readonly string[]).includes(format)
  ) {
    sendValidationError(
      res,
      400,
      'INVALID_FORMAT',
      `The "format" field must be one of: ${SUMMARY_FORMATS.join(', ')}.`,
    );
    return;
  }

  if (trimmed.length > INPUT_LIMITS.MAX_CHARS) {
    sendValidationError(
      res,
      413,
      'INPUT_TOO_LARGE',
      `Input exceeds the maximum limit of ${INPUT_LIMITS.MAX_CHARS.toLocaleString()} characters.`,
    );
    return;
  }

  const inputWordCount = countWords(trimmed);
  if (inputWordCount > INPUT_LIMITS.MAX_WORDS) {
    sendValidationError(
      res,
      413,
      'INPUT_TOO_LARGE',
      `Input exceeds the maximum limit of ${INPUT_LIMITS.MAX_WORDS.toLocaleString()} words (received ${inputWordCount.toLocaleString()} words).`,
    );
    return;
  }

  req.validatedSummarize = {
    text: trimmed,
    length: length as SummaryLength,
    format: format as SummaryFormat,
    inputWordCount,
  };

  next();
}
