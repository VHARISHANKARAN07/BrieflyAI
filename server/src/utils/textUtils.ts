export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Splits text into sentences while avoiding common abbreviations and decimal numbers.
 */
export function splitIntoSentences(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  // Protect common abbreviations and decimal numbers from splitting
  const protectedText = normalized
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|U\.S|U\.K|No|Fig|Eq|Vol|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\./gi, '$1<DOT>')
    .replace(/(\d)\.(\d)/g, '$1<DOT>$2');

  const rawSentences = protectedText.split(/(?<=[.!?]["'”’)]?)\s+(?=[A-Z0-9"“‘(])/);

  const sentences = rawSentences
    .map((s) => s.replace(/<DOT>/g, '.').trim())
    .filter((s) => s.length > 0);

  if (sentences.length === 0) {
    return [normalized];
  }

  return sentences;
}

/**
 * Splits text into chunks at sentence boundaries so each chunk stays within maxChunkChars.
 * Falls back to word boundaries only if a single sentence exceeds maxChunkChars.
 */
export function chunkTextAtSentences(text: string, maxChunkChars: number): string[] {
  if (text.length <= maxChunkChars) {
    return [text.trim()];
  }

  const sentences = splitIntoSentences(text);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > maxChunkChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      // Split oversized single sentence at word boundaries
      const words = sentence.split(/\s+/);
      let wordChunk = '';
      for (const word of words) {
        if ((wordChunk ? wordChunk.length + 1 : 0) + word.length > maxChunkChars) {
          if (wordChunk) chunks.push(wordChunk.trim());
          wordChunk = word;
        } else {
          wordChunk = wordChunk ? `${wordChunk} ${word}` : word;
        }
      }
      if (wordChunk) chunks.push(wordChunk.trim());
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxChunkChars) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = candidate;
    }
  }

  if (current) {
    chunks.push(current.trim());
  }

  return chunks;
}
