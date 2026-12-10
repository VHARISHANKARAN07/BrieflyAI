import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { INPUT_LIMITS, type ApiErrorResponse, type SummarizeResponse } from '@briefly/shared';
import { createApp } from '../src/app.js';
import { summarizeExtractive } from '../src/services/extractiveSummarizer.js';
import { preprocessEmailText } from '../src/utils/emailParser.js';
import { chunkTextAtSentences, countWords, splitIntoSentences } from '../src/utils/textUtils.js';

describe('textUtils', () => {
  it('counts words accurately', () => {
    assert.equal(countWords(''), 0);
    assert.equal(countWords('   \n\t  '), 0);
    assert.equal(countWords('Hello world from BrieflyAI.'), 4);
  });

  it('splits sentences without breaking abbreviations or decimals', () => {
    const sample =
      'Dr. Smith reported a 3.5% increase in Q4. Meanwhile, Prof. Lee noted 12 new studies. Is that clear? Yes!';
    const sentences = splitIntoSentences(sample);
    assert.equal(sentences.length, 4);
    assert.equal(sentences[0], 'Dr. Smith reported a 3.5% increase in Q4.');
  });

  it('chunks long text at sentence boundaries', () => {
    const s1 = 'First sentence is here.';
    const s2 = 'Second sentence is also here.';
    const s3 = 'Third sentence finishes it.';
    const chunks = chunkTextAtSentences(`${s1} ${s2} ${s3}`, 55);
    assert.equal(chunks.length, 2);
    assert.equal(chunks[0], `${s1} ${s2}`);
    assert.equal(chunks[1], s3);
  });
});

describe('extractiveSummarizer', () => {
  const article = [
    'Solar power adoption grew by 34% across Europe in 2025 according to the European Energy Council.',
    'Germany led installations with 14.2 gigawatts, followed by Spain with 8.9 gigawatts.',
    'Grid operators upgraded 420 substations to handle variable renewable generation.',
    'Battery storage costs fell by 18% year over year, making evening peak shifting economical.',
    'Analysts expect residential solar-plus-storage systems to double by 2028.',
    'However, permitting delays in rural municipalities remain a primary bottleneck for utility-scale projects.',
  ].join(' ');

  it('preserves complete sentences and respects paragraph format', () => {
    const short = summarizeExtractive(article, 'short', 'paragraph');
    const detailed = summarizeExtractive(article, 'detailed', 'paragraph');
    assert.ok(short.length > 0);
    assert.ok(countWords(short) < countWords(detailed));
    assert.ok(short.endsWith('.'));
  });

  it('outputs star key points when requested', () => {
    const points = summarizeExtractive(article, 'medium', 'key_points');
    const lines = points.split('\n');
    assert.ok(lines.length >= 2);
    for (const line of lines) {
      assert.ok(line.startsWith('★ '));
    }
  });

  it('cleans email headers and quoted replies', () => {
    const rawEmail = [
      'From: Alice <alice@example.com>',
      'To: Bob <bob@example.com>',
      'Subject: Q3 Budget Review',
      '',
      'Please approve the $45,000 cloud infrastructure budget by Friday.',
      'On Thu, Bob wrote:',
      '> Previous message details',
    ].join('\n');
    const cleaned = preprocessEmailText(rawEmail);
    assert.ok(cleaned.includes('Email Subject: Q3 Budget Review.'));
    assert.ok(cleaned.includes('$45,000'));
    assert.ok(!cleaned.includes('Previous message details'));
  });

  it('keeps very short input proportionally short', () => {
    const single = 'Water boils at 100 degrees Celsius at standard atmospheric pressure.';
    assert.equal(summarizeExtractive(single, 'detailed', 'paragraph'), single);
  });
});

describe('POST /api/summarize', () => {
  let server: http.Server;
  let baseUrl = '';

  before(async () => {
    process.env.SUMMARIZER_PROVIDER = 'extractive';
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('returns a valid summary response for valid input', async () => {
    const res = await fetch(`${baseUrl}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'BrieflyAI helps students and professionals distill long articles. It preserves key facts, numbers, and names. Clear summaries save time during research.',
        length: 'short',
        format: 'key_points',
      }),
    });

    assert.equal(res.status, 200);
    const data = (await res.json()) as SummarizeResponse;
    assert.equal(data.format, 'key_points');
    assert.equal(data.mode, 'extractive');
    assert.ok(data.inputWordCount > 0);
    assert.ok(data.summaryWordCount > 0);
    assert.ok(data.summary.includes('★ '));
    assert.ok(Array.isArray(data.highlights));
  });

  it('returns 400 for empty text', async () => {
    const res = await fetch(`${baseUrl}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ', length: 'medium', format: 'paragraph' }),
    });
    assert.equal(res.status, 400);
    const err = (await res.json()) as ApiErrorResponse;
    assert.equal(err.status, 400);
    assert.ok(err.message.length > 0);
  });

  it('returns 400 for invalid length or format', async () => {
    const res = await fetch(`${baseUrl}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Valid text.', length: 'huge', format: 'paragraph' }),
    });
    assert.equal(res.status, 400);
  });

  it('returns 413 for oversized word count', async () => {
    const oversized = Array.from({ length: INPUT_LIMITS.MAX_WORDS + 5 }, () => 'word').join(' ');
    const res = await fetch(`${baseUrl}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: oversized, length: 'short', format: 'paragraph' }),
    });
    assert.equal(res.status, 413);
    const err = (await res.json()) as ApiErrorResponse;
    assert.equal(err.status, 413);
  });
});
