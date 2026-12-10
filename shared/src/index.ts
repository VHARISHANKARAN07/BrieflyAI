export const SUMMARY_LENGTHS = ['short', 'medium', 'detailed'] as const;
export type SummaryLength = (typeof SUMMARY_LENGTHS)[number];

export const SUMMARY_FORMATS = ['paragraph', 'key_points'] as const;
export type SummaryFormat = (typeof SUMMARY_FORMATS)[number];

export type SummarizationMode = 'extractive' | 'ai';

export type InputSourceType = 'text' | 'pdf' | 'email';

export const INPUT_LIMITS = {
  MIN_CHARS: 1,
  MAX_CHARS: 60_000,
  MAX_WORDS: 10_000,
  MAX_FILE_BYTES: 10 * 1024 * 1024,
} as const;

export interface SummarizeRequest {
  text: string;
  length: SummaryLength;
  format: SummaryFormat;
}

export interface SummarizeResponse {
  summary: string;
  inputWordCount: number;
  summaryWordCount: number;
  format: SummaryFormat;
  mode: SummarizationMode;
  highlights?: string[];
  datesAndDeadlines?: string[];
  actionItems?: string[];
}

export interface ExtractResponse {
  text: string;
  wordCount: number;
  charCount: number;
  sourceType: InputSourceType;
  fileName: string;
}

export interface ApiErrorResponse {
  status: number;
  error: string;
  message: string;
}
