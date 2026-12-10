import { Fragment, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Check,
  CheckSquare,
  Copy,
  Download,
  FileText,
  FileUp,
  Loader2,
  Sparkles,
  Square,
  Star,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  INPUT_LIMITS,
  type SummarizeResponse,
  type SummaryFormat,
  type SummaryLength,
} from '@briefly/shared';
import { ApiClientError, extractFileApi, summarizeTextApi } from '../services/api';

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function parseBulletPoints(summary: string): string[] {
  return summary
    .split('\n')
    .map((line) => line.replace(/^[★✦\-*•]\s*/, '').trim())
    .filter((line) => line.length > 0);
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(text: string, terms: string[], enabled: boolean) {
  if (!enabled || terms.length === 0) return text;

  const validTerms = terms
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length);

  if (validTerms.length === 0) return text;

  const pattern = new RegExp(`\\b(${validTerms.map(escapeRegExp).join('|')})\\b`, 'gi');
  const parts = text.split(pattern);

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <strong key={idx} className="key-term">
        {part}
      </strong>
    ) : (
      <Fragment key={idx}>{part}</Fragment>
    ),
  );
}

export function DashboardSection({ userName }: { userName?: string | null }) {
  const [text, setText] = useState('');
  const [length, setLength] = useState<SummaryLength>('medium');
  const [format, setFormat] = useState<SummaryFormat>('paragraph');
  const [language] = useState<'English'>('English');

  const [isLoading, setIsLoading] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [result, setResult] = useState<SummarizeResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emptySubmitAttempted, setEmptySubmitAttempted] = useState(false);

  const [typedLength, setTypedLength] = useState(0);
  const [highlightEnabled, setHighlightEnabled] = useState(true);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  // Voice Note (Web Speech API)
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const txtInputRef = useRef<HTMLInputElement | null>(null);

  const wordCount = useMemo(() => countWords(text), [text]);
  const charCount = text.length;
  const isEmpty = text.trim().length === 0;
  const isOverWords = wordCount > INPUT_LIMITS.MAX_WORDS;
  const isOverChars = text.trim().length > INPUT_LIMITS.MAX_CHARS;
  const isOverLimit = isOverWords || isOverChars;

  let validationError: string | null = null;
  if (isOverWords) {
    validationError = `Your content has ${wordCount.toLocaleString()} words, exceeding the ${INPUT_LIMITS.MAX_WORDS.toLocaleString()}-word limit.`;
  } else if (isOverChars) {
    validationError = `Your content exceeds the ${INPUT_LIMITS.MAX_CHARS.toLocaleString()}-character limit.`;
  } else if (emptySubmitAttempted && isEmpty) {
    validationError = 'Please paste your document, message, or email, or upload a PDF/TXT file.';
  }

  // Stop speech when unmounting or when a new result arrives
  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  // Typing animation for generated summary
  const fullSummary = result?.summary ?? '';
  const isTyping = Boolean(result) && typedLength < fullSummary.length;

  useEffect(() => {
    setCopied(false);
    setFocusedIndex(null);
    if (speechSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    if (!result?.summary) {
      setTypedLength(0);
      return;
    }

    setTypedLength(0);
    const total = result.summary.length;
    const step = Math.max(4, Math.ceil(total / 85));

    const timer = setInterval(() => {
      setTypedLength((prev) => {
        const next = prev + step;
        if (next >= total) {
          clearInterval(timer);
          return total;
        }
        return next;
      });
    }, 18);

    return () => clearInterval(timer);
  }, [result, speechSupported]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(t);
  }, [copied]);

  const visibleSummary = useMemo(
    () => (result ? fullSummary.slice(0, typedLength) : ''),
    [result, fullSummary, typedLength],
  );

  async function handleFile(file: File) {
    setIsExtracting(true);
    setErrorMsg(null);
    setEmptySubmitAttempted(false);
    try {
      const extracted = await extractFileApi(file);
      setText(extracted.text);
      setUploadedFileName(extracted.fileName);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : 'Could not extract text from the uploaded file.',
      );
    } finally {
      setIsExtracting(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  async function handleSummarize() {
    if (isEmpty) {
      setEmptySubmitAttempted(true);
      textareaRef.current?.focus();
      return;
    }
    if (isOverLimit) {
      textareaRef.current?.focus();
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await summarizeTextApi({
        text: text.trim(),
        length,
        format,
      });
      setResult(response);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : 'Summarization failed. Your input has been preserved.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleClear() {
    if (speechSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    setText('');
    setResult(null);
    setErrorMsg(null);
    setUploadedFileName(null);
    setEmptySubmitAttempted(false);
    textareaRef.current?.focus();
  }

  async function handleCopy() {
    if (!result?.summary) return;
    try {
      await navigator.clipboard.writeText(result.summary);
      setCopied(true);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = result.summary;
      temp.setAttribute('readonly', '');
      temp.style.position = 'absolute';
      temp.style.left = '-9999px';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      setCopied(true);
    }
  }

  function handleDownload() {
    if (!result?.summary) return;
    const lines = [
      'BRIEFLY SUMMARY',
      `Mode: ${result.mode === 'ai' ? 'AI-generated' : 'Extractive'}`,
      `Words: ${result.summaryWordCount} (from ${result.inputWordCount})`,
      '',
      result.summary,
    ];
    if (result.datesAndDeadlines && result.datesAndDeadlines.length > 0) {
      lines.push('', 'Dates & Deadlines:', ...result.datesAndDeadlines.map((d) => `- ${d}`));
    }
    if (result.actionItems && result.actionItems.length > 0) {
      lines.push('', 'Action Items:', ...result.actionItems.map((a) => `- ${a}`));
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'briefly-summary.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleToggleVoice() {
    if (!speechSupported || !result?.summary) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanForSpeech = result.summary.replace(/[★✦]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanForSpeech);
    utterance.lang = 'en-US';
    utterance.rate = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  const highlightTerms = result?.highlights ?? [];

  return (
    <section
      id="dashboard"
      className="bg-[#F6F7FC] py-16 text-[#0B1020] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="font-heading text-3xl font-extrabold tracking-tight text-[#0B1020] sm:text-4xl">
            {userName ? `Welcome back, ${userName.split(' ')[0]}` : 'Welcome to Briefly'}
          </h2>
          <p className="mt-2.5 text-base text-[#8991A8] sm:text-lg">
            Turn lengthy content into clear insights.
          </p>
        </motion.div>

        {/* Main Rounded Workspace Card */}
        <div className="mt-10 rounded-[24px] border border-[#7965FF]/15 bg-white p-5 shadow-xl shadow-[#171B3A]/5 sm:p-8">
          {/* Summary Customization Bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#7965FF]/10 bg-[#F6F7FC] p-4">
            {/* Length */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8991A8]">
                Length
              </span>
              <div
                role="radiogroup"
                aria-label="Summary Length"
                className="inline-flex rounded-xl border border-[#7965FF]/15 bg-white p-1"
              >
                {(
                  [
                    { value: 'short', label: 'Short' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'detailed', label: 'Detailed' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={length === opt.value}
                    disabled={isLoading}
                    onClick={() => setLength(opt.value)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      length === opt.value
                        ? 'bg-[#7965FF] text-white shadow-sm shadow-[#7965FF]/40'
                        : 'text-[#171B3A]/75 hover:text-[#0B1020]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Format */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8991A8]">
                Format
              </span>
              <div
                role="radiogroup"
                aria-label="Output Format"
                className="inline-flex rounded-xl border border-[#7965FF]/15 bg-white p-1"
              >
                {(
                  [
                    { value: 'paragraph', label: 'Paragraph' },
                    { value: 'key_points', label: 'Bullet Points' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={format === opt.value}
                    disabled={isLoading}
                    onClick={() => setFormat(opt.value)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      format === opt.value
                        ? 'bg-[#7965FF] text-white shadow-sm shadow-[#7965FF]/40'
                        : 'text-[#171B3A]/75 hover:text-[#0B1020]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Language */}
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8991A8]">
                Language
              </span>
              <span className="rounded-xl border border-[#7965FF]/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#171B3A]">
                {language}
              </span>
            </div>
          </div>

          {/* Two Panels */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* LEFT PANEL — INPUT CONTENT */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col rounded-2xl border p-5 transition-colors ${
                isDragging
                  ? 'border-[#7965FF] bg-[#7965FF]/5'
                  : 'border-slate-200 bg-[#F6F7FC]/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-lg font-bold text-[#0B1020]">
                  Your Content
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFile(f);
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={txtInputRef}
                    type="file"
                    accept=".txt,.eml,text/plain,message/rfc822"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFile(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={isExtracting || isLoading}
                    onClick={() => pdfInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#7965FF]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#171B3A] shadow-sm transition-colors hover:border-[#7965FF] hover:text-[#7965FF] disabled:opacity-50 cursor-pointer"
                  >
                    <FileUp className="h-3.5 w-3.5 text-[#7965FF]" />
                    Upload PDF
                  </button>
                  <button
                    type="button"
                    disabled={isExtracting || isLoading}
                    onClick={() => txtInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#171B3A] shadow-sm transition-colors hover:border-[#7965FF] hover:text-[#7965FF] disabled:opacity-50 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#55D6E8]" />
                    Upload TXT
                  </button>
                </div>
              </div>

              {uploadedFileName && (
                <div className="mt-2.5 inline-flex items-center gap-2 self-start rounded-lg bg-[#7965FF]/10 px-3 py-1 text-xs font-medium text-[#7965FF]">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Loaded: {uploadedFileName}</span>
                </div>
              )}

              {isExtracting && (
                <div className="mt-2.5 flex items-center gap-2 text-xs font-medium text-[#7965FF]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Extracting text from file...</span>
                </div>
              )}

              <label htmlFor="briefly-input" className="sr-only">
                Your Content
              </label>
              <textarea
                ref={textareaRef}
                id="briefly-input"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (emptySubmitAttempted && e.target.value.trim()) {
                    setEmptySubmitAttempted(false);
                  }
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Paste your document, message, or email here..."
                className={`mt-3 min-h-[290px] w-full flex-1 resize-y rounded-xl border bg-white p-4 text-sm leading-relaxed text-[#0B1020] placeholder:text-[#8991A8] focus:border-[#7965FF] focus:outline-none ${
                  validationError || isOverLimit
                    ? 'border-red-400'
                    : 'border-slate-200'
                }`}
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8991A8]">
                <span className={isOverLimit ? 'font-semibold text-red-600' : ''}>
                  {charCount.toLocaleString()} / {INPUT_LIMITS.MAX_CHARS.toLocaleString()} chars ·{' '}
                  {wordCount.toLocaleString()} / {INPUT_LIMITS.MAX_WORDS.toLocaleString()} words
                </span>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!text && !result && !errorMsg && !uploadedFileName}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium text-[#8991A8] transition-colors hover:bg-slate-200/60 hover:text-[#0B1020] disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {validationError}
                </div>
              )}
            </div>

            {/* RIGHT PANEL — GENERATED SUMMARY */}
            <div className="flex flex-col rounded-2xl border border-slate-200 bg-[#F6F7FC]/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-lg font-bold text-[#0B1020]">
                  Your Summary
                </h3>

                {result && (
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        result.mode === 'ai'
                          ? 'bg-[#7965FF]/15 text-[#7965FF]'
                          : 'bg-slate-200 text-[#171B3A]'
                      }`}
                    >
                      {result.mode === 'ai' ? 'AI-generated' : 'Extractive'}
                    </span>
                    <span className="text-xs text-[#8991A8]">
                      {result.summaryWordCount} words
                    </span>
                  </div>
                )}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {errorMsg}
                </div>
              )}

              {result && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#171B3A]/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={highlightEnabled}
                      onChange={(e) => setHighlightEnabled(e.target.checked)}
                      className="accent-[#7965FF]"
                    />
                    <span>Highlight key words</span>
                  </label>

                  {isTyping && (
                    <button
                      type="button"
                      onClick={() => setTypedLength(fullSummary.length)}
                      className="text-xs font-semibold text-[#7965FF] hover:underline cursor-pointer"
                    >
                      Show full summary
                    </button>
                  )}
                </div>
              )}

              <div
                aria-live="polite"
                className="mt-3 flex-1 rounded-xl border border-slate-200/80 bg-white p-4 text-sm leading-relaxed text-[#0B1020]"
              >
                {isLoading ? (
                  <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7965FF] to-[#55D6E8] text-white shadow-lg shadow-[#7965FF]/30">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                    <p className="text-sm font-medium text-[#171B3A]">
                      Analyzing your content and extracting key insights...
                    </p>
                  </div>
                ) : !result ? (
                  <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 text-center">
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F6F7FC] text-[#7965FF] border border-[#7965FF]/20">
                      <FileText className="h-7 w-7" />
                      <Sparkles className="absolute -right-1.5 -top-1.5 h-5 w-5 text-[#55D6E8]" />
                    </div>
                    <p className="font-heading text-sm font-bold text-[#171B3A]">
                      Ready to Summarize
                    </p>
                    <p className="max-w-xs text-xs text-[#8991A8]">
                      Paste text or upload a PDF/TXT file on the left, then click{' '}
                      <strong>Summarize Now</strong>.
                    </p>
                  </div>
                ) : result.format === 'key_points' ? (
                  <ul className="space-y-2.5">
                    {parseBulletPoints(visibleSummary).map((point, idx) => (
                      <li
                        key={idx}
                        onClick={() =>
                          setFocusedIndex((prev) => (prev === idx ? null : idx))
                        }
                        className={`flex items-start gap-2.5 rounded-xl border p-3 transition-colors cursor-pointer ${
                          focusedIndex === idx
                            ? 'border-[#7965FF]/40 bg-[#F6F7FC]'
                            : 'border-slate-100 bg-[#F6F7FC]/50 hover:border-[#7965FF]/25'
                        }`}
                      >
                        <Star className="mt-0.5 h-4 w-4 shrink-0 fill-[#7965FF] text-[#7965FF]" />
                        <span className="leading-relaxed">
                          {renderHighlightedText(point, highlightTerms, highlightEnabled)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="leading-7 text-[#171B3A]">
                    {splitSentences(visibleSummary).map((sentence, idx) => (
                      <Fragment key={idx}>
                        <span
                          onClick={() =>
                            setFocusedIndex((prev) => (prev === idx ? null : idx))
                          }
                          className={`rounded px-0.5 transition-colors cursor-pointer ${
                            focusedIndex === idx
                              ? 'bg-[#7965FF]/15'
                              : 'hover:bg-[#F6F7FC]'
                          }`}
                        >
                          {renderHighlightedText(sentence, highlightTerms, highlightEnabled)}
                        </span>{' '}
                      </Fragment>
                    ))}
                  </p>
                )}

                {/* Detected Dates & Action Items */}
                {result && !isTyping && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                    {result.datesAndDeadlines && result.datesAndDeadlines.length > 0 && (
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7965FF]">
                          <Calendar className="h-3.5 w-3.5" />
                          Dates & Deadlines
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {result.datesAndDeadlines.map((d, i) => (
                            <span
                              key={i}
                              className="rounded-lg border border-[#7965FF]/20 bg-[#F6F7FC] px-2.5 py-1 text-xs font-medium text-[#171B3A]"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {result.actionItems && result.actionItems.length > 0 && (
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1020]">
                          <CheckSquare className="h-3.5 w-3.5 text-[#55D6E8]" />
                          Action Items
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {result.actionItems.map((item, i) => (
                            <li
                              key={i}
                              className="rounded-lg bg-[#F6F7FC] px-2.5 py-1.5 text-xs text-[#171B3A]"
                            >
                              • {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons: Copy, Download, Voice Output */}
              {result && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#171B3A] shadow-sm transition-colors hover:border-[#7965FF] hover:text-[#7965FF] cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#171B3A] shadow-sm transition-colors hover:border-[#7965FF] hover:text-[#7965FF] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </button>

                    {speechSupported && (
                      <button
                        type="button"
                        onClick={handleToggleVoice}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer ${
                          isSpeaking
                            ? 'border-[#7965FF] bg-[#7965FF] text-white'
                            : 'border-slate-200 bg-white text-[#171B3A] hover:border-[#7965FF] hover:text-[#7965FF]'
                        }`}
                      >
                        {isSpeaking ? (
                          <>
                            <Square className="h-3 w-3 fill-current" />
                            <span>Stop Voice</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5 text-[#7965FF]" />
                            <span>Listen (Voice Note)</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}

              <p className="mt-3 text-[11px] text-[#8991A8]">
                Summaries may omit details. Verify important dates, numbers, and facts
                against the original content.
              </p>
            </div>
          </div>

          {/* CENTRE ACTION BUTTON */}
          <div className="mt-7 flex justify-center">
            <button
              type="button"
              disabled={isLoading || isExtracting || isOverLimit}
              onClick={handleSummarize}
              className="btn-gradient inline-flex min-w-[230px] items-center justify-center gap-2 rounded-2xl px-8 py-4 text-base font-bold text-white shadow-xl shadow-[#7965FF]/35 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Summarizing...</span>
                </>
              ) : (
                <span>✦ Summarize Now</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
