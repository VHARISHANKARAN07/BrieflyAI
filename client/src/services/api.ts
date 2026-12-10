import type {
  ApiErrorResponse,
  ExtractResponse,
  SummarizeRequest,
  SummarizeResponse,
} from '@briefly/shared';

export class ApiClientError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiClientError';
  }
}

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';

export async function summarizeTextApi(
  payload: SummarizeRequest,
): Promise<SummarizeResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/summarize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiClientError(
      0,
      'Unable to connect to the server. Please check your connection and try again.',
    );
  }

  let data: SummarizeResponse | ApiErrorResponse | null = null;
  try {
    data = (await response.json()) as SummarizeResponse | ApiErrorResponse;
  } catch {
    throw new ApiClientError(
      response.status,
      'Received an unexpected response from the server.',
    );
  }

  if (!response.ok) {
    const errBody = data as ApiErrorResponse;
    throw new ApiClientError(
      response.status,
      errBody?.message || 'Summarization failed. Please try again.',
    );
  }

  return data as SummarizeResponse;
}

export async function extractFileApi(file: File): Promise<ExtractResponse> {
  const formData = new FormData();
  formData.append('file', file);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/extract`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new ApiClientError(
      0,
      'Unable to connect to the server to extract the file.',
    );
  }

  let data: ExtractResponse | ApiErrorResponse | null = null;
  try {
    data = (await response.json()) as ExtractResponse | ApiErrorResponse;
  } catch {
    throw new ApiClientError(
      response.status,
      'Received an unexpected response while reading the file.',
    );
  }

  if (!response.ok) {
    const errBody = data as ApiErrorResponse;
    throw new ApiClientError(
      response.status,
      errBody?.message || 'Could not extract text from this file.',
    );
  }

  return data as ExtractResponse;
}
