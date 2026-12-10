import type { NextFunction, Request, Response } from 'express';
import type { SummarizeResponse } from '@briefly/shared';
import { summarizeText } from '../services/summarizationService.js';
import { logOperation } from '../utils/logger.js';
import { countWords } from '../utils/textUtils.js';

export async function handleSummarize(
  req: Request,
  res: Response<SummarizeResponse>,
  next: NextFunction,
): Promise<void> {
  const start = Date.now();
  const payload = req.validatedSummarize;

  if (!payload) {
    next(new Error('Validated payload missing'));
    return;
  }

  try {
    const result = await summarizeText(payload.text, payload.length, payload.format);
    const summaryWordCount = countWords(result.summary);
    const durationMs = Date.now() - start;

    logOperation({
      event: 'summarize_success',
      status: 200,
      durationMs,
      inputWordCount: payload.inputWordCount,
      inputCharCount: payload.text.length,
      summaryWordCount,
      mode: result.mode,
      length: payload.length,
      format: payload.format,
    });

    res.status(200).json({
      summary: result.summary,
      inputWordCount: payload.inputWordCount,
      summaryWordCount,
      format: payload.format,
      mode: result.mode,
      highlights: result.highlights,
      datesAndDeadlines: result.datesAndDeadlines,
      actionItems: result.actionItems,
    });
  } catch (err) {
    const durationMs = Date.now() - start;
    const status =
      err && typeof err === 'object' && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const errorCode =
      err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
        ? err.code
        : 'SUMMARIZATION_FAILED';

    logOperation({
      event: 'summarize_error',
      status,
      durationMs,
      inputWordCount: payload.inputWordCount,
      inputCharCount: payload.text.length,
      length: payload.length,
      format: payload.format,
      errorCode,
    });

    next(err);
  }
}
