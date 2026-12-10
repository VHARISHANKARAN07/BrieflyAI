interface OperationalLog {
  event: string;
  status: number;
  durationMs: number;
  inputWordCount?: number;
  inputCharCount?: number;
  summaryWordCount?: number;
  mode?: string;
  length?: string;
  format?: string;
  errorCode?: string;
}

/**
 * Logs only operational metadata. Never logs submitted text, summaries, or credentials.
 */
export function logOperation(entry: OperationalLog): void {
  const payload = {
    timestamp: new Date().toISOString(),
    ...entry,
  };
  console.info(JSON.stringify(payload));
}
