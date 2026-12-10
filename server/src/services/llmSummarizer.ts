import type { SummaryFormat, SummaryLength } from '@briefly/shared';
import { AppError } from '../middleware/errorHandler.js';
import { chunkTextAtSentences } from '../utils/textUtils.js';

export type ExternalProvider = 'openai' | 'gemini';

export interface LlmConfig {
  provider: ExternalProvider;
  apiKey: string;
  model: string;
  baseUrl?: string;
  timeoutMs: number;
}

const CHUNK_MAX_CHARS = 14_000;

const LENGTH_GUIDANCE: Record<SummaryLength, string> = {
  short: 'concise (roughly 2-4 sentences or 3-4 brief bullet points, ~50-90 words)',
  medium: 'balanced (roughly 4-7 sentences or 4-6 bullet points, ~110-190 words)',
  detailed: 'thorough (roughly 7-12 sentences or 6-9 bullet points, ~200-340 words)',
};

function buildPrompt(text: string, length: SummaryLength, format: SummaryFormat, isChunk = false): string {
  const formatInstruction =
    format === 'key_points'
      ? 'Format the output as clear key points, each starting with "★ " on its own line. Each point should state one distinct insight or content item. Do not add a title or intro.'
      : 'Format the output as cohesive, well-structured paragraph prose synthesizing the entire text. Do not add a title, heading, or bullet points.';

  const scopeNote = isChunk
    ? 'This is one section of a longer document. Preserve all key facts, names, numbers, dates, qualifications, and relationships from this section.'
    : `Target length: ${LENGTH_GUIDANCE[length]}. If the input is very short, keep the summary proportionally short.`;

  return [
    'Summarize the following text accurately.',
    'Rules:',
    '- Preserve central ideas, names, numbers, qualifications, and relationships.',
    '- Do NOT invent or add any facts not present in the source text.',
    '- Never cut off a sentence mid-thought.',
    `- ${scopeNote}`,
    `- ${formatInstruction}`,
    '',
    'Source text:',
    text,
  ].join('\n');
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AppError(
        504,
        'PROVIDER_TIMEOUT',
        'The summarization service timed out. Please try again or shorten your text.',
      );
    }
    throw new AppError(
      502,
      'PROVIDER_UNREACHABLE',
      'Could not reach the summarization provider. Please try again later.',
    );
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAI(prompt: string, config: LlmConfig): Promise<string> {
  const baseUrl = (config.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const response = await fetchWithTimeout(
    `${baseUrl}/chat/completions`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              'You are a precise summarization assistant. Only state facts directly supported by the provided text.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    },
    config.timeoutMs,
  );

  if (!response.ok) {
    throw new AppError(
      502,
      'PROVIDER_ERROR',
      `The summarization provider returned an error (status ${response.status}).`,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new AppError(
      502,
      'EMPTY_PROVIDER_RESPONSE',
      'The summarization provider returned an empty response.',
    );
  }
  return content;
}

async function callGemini(prompt: string, config: LlmConfig): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.model,
  )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  const response = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
        },
      }),
    },
    config.timeoutMs,
  );

  if (!response.ok) {
    throw new AppError(
      502,
      'PROVIDER_ERROR',
      `The summarization provider returned an error (status ${response.status}).`,
    );
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const content = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!content) {
    throw new AppError(
      502,
      'EMPTY_PROVIDER_RESPONSE',
      'The summarization provider returned an empty response.',
    );
  }
  return content;
}

async function invokeProvider(prompt: string, config: LlmConfig): Promise<string> {
  if (config.provider === 'openai') {
    return callOpenAI(prompt, config);
  }
  return callGemini(prompt, config);
}

export async function summarizeWithLlm(
  text: string,
  length: SummaryLength,
  format: SummaryFormat,
  config: LlmConfig,
): Promise<string> {
  const chunks = chunkTextAtSentences(text, CHUNK_MAX_CHARS);

  if (chunks.length === 1) {
    return invokeProvider(buildPrompt(chunks[0], length, format, false), config);
  }

  // Hierarchical map-reduce summarization for inputs exceeding context chunk size
  const chunkSummaries: string[] = [];
  for (const chunk of chunks) {
    const partial = await invokeProvider(
      buildPrompt(chunk, 'medium', 'paragraph', true),
      config,
    );
    chunkSummaries.push(partial);
  }

  const combined = chunkSummaries.join('\n\n');
  return invokeProvider(buildPrompt(combined, length, format, false), config);
}
