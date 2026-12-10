import type { SummaryFormat, SummaryLength } from '@briefly/shared';
import { countWords, splitIntoSentences } from '../utils/textUtils.js';

const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
  'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
  'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more',
  'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once',
  'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same',
  'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs',
  'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those',
  'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were',
  'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with',
  'would', 'you', 'your', 'yours', 'yourself', 'yourselves', 'also', 'however',
  'therefore', 'thus', 'since', 'although', 'though', 'while', 'whereas',
]);

const LENGTH_CONFIG: Record<
  SummaryLength,
  { ratio: number; minSentences: number; maxSentences: number; maxTargetWords: number }
> = {
  short: { ratio: 0.22, minSentences: 2, maxSentences: 4, maxTargetWords: 95 },
  medium: { ratio: 0.38, minSentences: 3, maxSentences: 7, maxTargetWords: 195 },
  detailed: { ratio: 0.58, minSentences: 4, maxSentences: 12, maxTargetWords: 350 },
};

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function buildTfIdfVectors(sentenceTokens: string[][]): Array<Map<string, number>> {
  const docCount = sentenceTokens.length;
  const df = new Map<string, number>();

  for (const tokens of sentenceTokens) {
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  return sentenceTokens.map((tokens) => {
    const tf = new Map<string, number>();
    for (const term of tokens) {
      tf.set(term, (tf.get(term) ?? 0) + 1);
    }

    const vec = new Map<string, number>();
    const len = Math.max(tokens.length, 1);
    for (const [term, count] of tf.entries()) {
      const idf = Math.log((docCount + 1) / ((df.get(term) ?? 0) + 1)) + 1;
      vec.set(term, (count / len) * idf);
    }
    return vec;
  });
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, valA] of a.entries()) {
    normA += valA * valA;
    const valB = b.get(term);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }
  for (const valB of b.values()) {
    normB += valB * valB;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Computes TextRank-style centrality scores across all sentences using power iteration,
 * ensuring central themes from any part of the text are surfaced rather than just opening lines.
 */
function computeTextRankScores(vectors: Array<Map<string, number>>): number[] {
  const n = vectors.length;
  if (n === 0) return [];
  if (n === 1) return [1];

  const simMatrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const rowSums: number[] = Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const sim = cosineSimilarity(vectors[i], vectors[j]);
      simMatrix[i][j] = sim;
      simMatrix[j][i] = sim;
      rowSums[i] += sim;
      rowSums[j] += sim;
    }
  }

  const damping = 0.85;
  let ranks = Array(n).fill(1 / n);

  for (let iter = 0; iter < 15; iter++) {
    const next = Array(n).fill((1 - damping) / n);
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        if (i !== j && rowSums[j] > 0) {
          sum += (simMatrix[j][i] / rowSums[j]) * ranks[j];
        }
      }
      next[i] += damping * sum;
    }
    ranks = next;
  }

  const maxRank = Math.max(...ranks, 1e-9);
  return ranks.map((r) => r / maxRank);
}

function computeFeatureBonus(sentence: string, index: number, total: number): number {
  const hasNumbers = /\d/.test(sentence) ? 0.14 : 0;
  const innerProperNouns = (sentence.slice(1).match(/\b[A-Z][a-z]{2,}\b/g) ?? []).length;
  const entityBonus = Math.min(innerProperNouns * 0.06, 0.2);

  // Very mild position nudge for thesis/conclusion without overriding content centrality
  let positionBonus = 0;
  if (index === 0) positionBonus = 0.04;
  else if (index === total - 1 && total > 3) positionBonus = 0.04;

  // Prefer informative sentences over tiny fragments
  const words = countWords(sentence);
  const lengthPenalty = words < 6 ? -0.15 : 0;

  return hasNumbers + entityBonus + positionBonus + lengthPenalty;
}

export function extractKeyTerms(summary: string, sourceText: string): string[] {
  const tokens = tokenizeWords(sourceText);
  const freq = new Map<string, number>();
  for (const t of tokens) {
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }

  const summaryTokens = new Set(tokenizeWords(summary));
  const candidates: Array<{ term: string; score: number }> = [];

  for (const term of summaryTokens) {
    const count = freq.get(term) ?? 1;
    if (term.length >= 4) {
      candidates.push({ term, score: count * (1 + term.length * 0.05) });
    }
  }

  // Also include numbers/percentages/currencies and capitalized terms present in the summary
  const exactEntities = summary.match(/\b(?:[A-Z][a-zA-Z0-9-]{2,}|\d+(?:[.,]\d+)?%?)\b/g) ?? [];
  const entitySet = new Set<string>();
  for (const ent of exactEntities) {
    if (!STOPWORDS.has(ent.toLowerCase())) {
      entitySet.add(ent);
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const topTerms = candidates.slice(0, 8).map((c) => c.term);
  const merged = new Set<string>([...Array.from(entitySet).slice(0, 6), ...topTerms]);

  return Array.from(merged).slice(0, 12);
}

export function extractDatesAndDeadlines(sourceText: string): string[] {
  const patterns = [
    /\b(?:by|before|until|due|on)\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|tomorrow|today|next\s+week|end\s+of\s+(?:day|week|month|quarter|year)|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\b/gi,
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})\b/gi,
    /\b\d{4}-\d{2}-\d{2}\b/g,
    /\bQ[1-4]\s+\d{4}\b/g,
  ];

  const found = new Set<string>();
  for (const regex of patterns) {
    const matches = sourceText.match(regex) ?? [];
    for (const m of matches) {
      const cleaned = m.trim();
      if (cleaned.length >= 4) {
        found.add(cleaned);
      }
      if (found.size >= 6) break;
    }
    if (found.size >= 6) break;
  }
  return Array.from(found);
}

export function extractActionItems(sourceText: string): string[] {
  const sentences = splitIntoSentences(sourceText);
  const actionPattern =
    /\b(please|need to|must|should|action item|next step|follow up|approve|submit|review|schedule|send|prepare|complete|verify|finalize|deliver|update)\b/i;

  const items: string[] = [];
  for (const s of sentences) {
    if (actionPattern.test(s) && s.length <= 220) {
      items.push(s);
    }
    if (items.length >= 5) break;
  }
  return items;
}

export function summarizeExtractive(
  text: string,
  length: SummaryLength,
  format: SummaryFormat,
): string {
  const sentences = splitIntoSentences(text);
  if (sentences.length === 0) return '';

  if (sentences.length <= 2) {
    if (format === 'key_points') {
      return sentences.map((s) => `★ ${s}`).join('\n');
    }
    return sentences.join(' ');
  }

  const sentenceTokens = sentences.map(tokenizeWords);
  const vectors = buildTfIdfVectors(sentenceTokens);
  const textRank = computeTextRankScores(vectors);

  // Average TF-IDF weight per sentence as secondary relevance signal
  const tfidfRelevance = vectors.map((vec) => {
    let sum = 0;
    for (const v of vec.values()) sum += v;
    return sum / Math.max(vec.size, 1);
  });
  const maxTfidf = Math.max(...tfidfRelevance, 1e-9);

  const relevanceScores = sentences.map((sentence, idx) => {
    const rankScore = textRank[idx] * 0.6;
    const tfidfScore = (tfidfRelevance[idx] / maxTfidf) * 0.4;
    const bonus = computeFeatureBonus(sentence, idx, sentences.length);
    return rankScore + tfidfScore + bonus;
  });

  const cfg = LENGTH_CONFIG[length];
  const desiredCount = Math.min(
    sentences.length,
    Math.max(
      cfg.minSentences,
      Math.min(cfg.maxSentences, Math.round(sentences.length * cfg.ratio)),
    ),
  );

  // Maximal Marginal Relevance (MMR) selection for broad, non-redundant coverage
  const selectedIndices: number[] = [];
  const remaining = new Set<number>(sentences.map((_, i) => i));
  let runningWords = 0;
  const lambda = 0.72;

  while (selectedIndices.length < desiredCount && remaining.size > 0) {
    let bestIdx = -1;
    let bestMmr = -Infinity;

    for (const idx of remaining) {
      const words = countWords(sentences[idx]);
      if (selectedIndices.length > 0 && runningWords + words > cfg.maxTargetWords) {
        continue;
      }

      let maxSim = 0;
      for (const selIdx of selectedIndices) {
        const sim = cosineSimilarity(vectors[idx], vectors[selIdx]);
        if (sim > maxSim) maxSim = sim;
      }

      const mmr = lambda * relevanceScores[idx] - (1 - lambda) * maxSim;
      if (mmr > bestMmr) {
        bestMmr = mmr;
        bestIdx = idx;
      }
    }

    if (bestIdx === -1) break;
    selectedIndices.push(bestIdx);
    remaining.delete(bestIdx);
    runningWords += countWords(sentences[bestIdx]);
  }

  if (selectedIndices.length === 0) {
    let topIdx = 0;
    for (let i = 1; i < relevanceScores.length; i++) {
      if (relevanceScores[i] > relevanceScores[topIdx]) topIdx = i;
    }
    selectedIndices.push(topIdx);
  }

  selectedIndices.sort((a, b) => a - b);
  const chosenSentences = selectedIndices.map((i) => sentences[i]);

  if (format === 'key_points') {
    return chosenSentences.map((s) => `★ ${s}`).join('\n');
  }

  return chosenSentences.join(' ');
}
