import type { SummarizationMode, SummaryFormat, SummaryLength } from '@briefly/shared';
import { preprocessEmailText } from '../utils/emailParser.js';
import {
  extractActionItems,
  extractDatesAndDeadlines,
  extractKeyTerms,
  summarizeExtractive,
} from './extractiveSummarizer.js';
import { summarizeWithLlm, type LlmConfig } from './llmSummarizer.js';

export interface SummarizationResult {
  summary: string;
  mode: SummarizationMode;
  highlights: string[];
  datesAndDeadlines: string[];
  actionItems: string[];
}

function resolveLlmConfig(): LlmConfig | null {
  const provider = (process.env.SUMMARIZER_PROVIDER ?? 'extractive').trim().toLowerCase();
  const timeoutRaw = Number(process.env.REQUEST_TIMEOUT_MS ?? '25000');
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : 25000;

  if (provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      return null;
    }
    return {
      provider: 'openai',
      apiKey,
      model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
      baseUrl: process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1',
      timeoutMs,
    };
  }

  if (provider === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return null;
    }
    return {
      provider: 'gemini',
      apiKey,
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash',
      timeoutMs,
    };
  }

  return null;
}

export function getActiveSummarizationMode(): SummarizationMode {
  return resolveLlmConfig() ? 'ai' : 'extractive';
}

export async function summarizeText(
  rawText: string,
  length: SummaryLength,
  format: SummaryFormat,
): Promise<SummarizationResult> {
  const cleanedText = preprocessEmailText(rawText);
  const llmConfig = resolveLlmConfig();

  const datesAndDeadlines = extractDatesAndDeadlines(cleanedText);
  const actionItems = extractActionItems(cleanedText);

  if (!llmConfig) {
    const summary = summarizeExtractive(cleanedText, length, format);
    return {
      summary,
      mode: 'extractive',
      highlights: extractKeyTerms(summary, cleanedText),
      datesAndDeadlines,
      actionItems,
    };
  }

  const summary = await summarizeWithLlm(cleanedText, length, format, llmConfig);
  return {
    summary,
    mode: 'ai',
    highlights: extractKeyTerms(summary, cleanedText),
    datesAndDeadlines,
    actionItems,
  };
}
