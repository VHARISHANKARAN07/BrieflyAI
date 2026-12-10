import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { PDFParse } from 'pdf-parse';
import { INPUT_LIMITS, type ExtractResponse, type InputSourceType } from '@briefly/shared';
import { AppError } from '../middleware/errorHandler.js';
import { preprocessEmailText } from '../utils/emailParser.js';
import { logOperation } from '../utils/logger.js';
import { countWords } from '../utils/textUtils.js';

export async function handleExtractFile(
  req: Request,
  res: Response<ExtractResponse>,
  next: NextFunction,
): Promise<void> {
  const start = Date.now();
  const file = req.file;

  if (!file) {
    next(new AppError(400, 'MISSING_FILE', 'Please select a PDF, EML, or TXT file to upload.'));
    return;
  }

  const ext = path.extname(file.originalname).toLowerCase();
  let sourceType: InputSourceType = 'text';
  let extractedText = '';

  try {
    if (ext === '.pdf' || file.mimetype === 'application/pdf') {
      sourceType = 'pdf';
      const parser = new PDFParse({ data: file.buffer });
      try {
        const parsed = await parser.getText();
        extractedText = (parsed.text ?? '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      } finally {
        await parser.destroy();
      }
    } else if (
      ext === '.eml' ||
      file.mimetype === 'message/rfc822' ||
      ext === '.txt' ||
      file.mimetype === 'text/plain'
    ) {
      const raw = file.buffer.toString('utf8').trim();
      if (ext === '.eml' || file.mimetype === 'message/rfc822') {
        sourceType = 'email';
        extractedText = preprocessEmailText(raw);
      } else {
        extractedText = raw;
      }
    } else {
      throw new AppError(
        400,
        'UNSUPPORTED_FILE_TYPE',
        'Unsupported file type. Please upload a .pdf, .eml, or .txt file.',
      );
    }

    if (!extractedText) {
      throw new AppError(
        400,
        'EMPTY_EXTRACTED_TEXT',
        'No readable text could be extracted from the uploaded file.',
      );
    }

    const wordCount = countWords(extractedText);
    const charCount = extractedText.length;

    if (charCount > INPUT_LIMITS.MAX_CHARS || wordCount > INPUT_LIMITS.MAX_WORDS) {
      throw new AppError(
        413,
        'INPUT_TOO_LARGE',
        `Extracted text (${wordCount.toLocaleString()} words) exceeds the ${INPUT_LIMITS.MAX_WORDS.toLocaleString()}-word / ${INPUT_LIMITS.MAX_CHARS.toLocaleString()}-character limit.`,
      );
    }

    logOperation({
      event: 'extract_success',
      status: 200,
      durationMs: Date.now() - start,
      inputWordCount: wordCount,
      inputCharCount: charCount,
      mode: sourceType,
    });

    res.status(200).json({
      text: extractedText,
      wordCount,
      charCount,
      sourceType,
      fileName: file.originalname,
    });
  } catch (err) {
    logOperation({
      event: 'extract_error',
      status: err instanceof AppError ? err.status : 500,
      durationMs: Date.now() - start,
      errorCode: err instanceof AppError ? err.code : 'EXTRACT_FAILED',
    });
    next(err);
  }
}
