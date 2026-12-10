import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { INPUT_LIMITS } from '@briefly/shared';
import { handleExtractFile } from '../controllers/extractController.js';
import { handleSummarize } from '../controllers/summarizeController.js';
import { AppError } from '../middleware/errorHandler.js';
import { validateSummarizeRequest } from '../middleware/validateSummarize.js';
import { getActiveSummarizationMode } from '../services/summarizationService.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: INPUT_LIMITS.MAX_FILE_BYTES,
  },
});

function handleUploadMiddleware(req: Request, res: Response, next: NextFunction): void {
  upload.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(new AppError(413, 'FILE_TOO_LARGE', 'File size exceeds the 10 MB upload limit.'));
        return;
      }
      next(new AppError(400, 'UPLOAD_ERROR', 'Could not process the uploaded file.'));
      return;
    }
    if (err) {
      next(err);
      return;
    }
    next();
  });
}

export const summarizeRouter = Router();

summarizeRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    mode: getActiveSummarizationMode(),
  });
});

summarizeRouter.post('/summarize', validateSummarizeRequest, handleSummarize);
summarizeRouter.post('/extract', handleUploadMiddleware, handleExtractFile);
