import { useRef, useState, type DragEvent, type RefObject } from 'react';
import { INPUT_LIMITS } from '@briefly/shared';

interface TextInputPanelProps {
  text: string;
  wordCount: number;
  isOverLimit: boolean;
  validationError: string | null;
  uploadedFileName: string | null;
  isExtractingFile: boolean;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  onFileSelected: (file: File) => void;
}

export function TextInputPanel({
  text,
  wordCount,
  isOverLimit,
  validationError,
  uploadedFileName,
  isExtractingFile,
  textareaRef,
  onChange,
  onFileSelected,
}: TextInputPanelProps) {
  const charCount = text.length;
  const hasError = Boolean(validationError) || isOverLimit;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  }

  return (
    <div>
      <div className="panel-header">
        <h2 className="panel-title">Source Input</h2>
        <span className="limit-badge">
          Limit: {INPUT_LIMITS.MAX_WORDS.toLocaleString()} words /{' '}
          {INPUT_LIMITS.MAX_CHARS.toLocaleString()} chars
        </span>
      </div>

      <div
        className={`upload-bar${isDragging ? ' is-dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <span className="upload-info">
          {isExtractingFile ? (
            'Extracting text from file…'
          ) : uploadedFileName ? (
            <>
              Loaded: <span className="upload-filename">{uploadedFileName}</span>
            </>
          ) : (
            'Drop a PDF, Email (.eml), or TXT file here'
          )}
        </span>

        <input
          ref={fileInputRef}
          type="file"
          id="file-upload-input"
          className="sr-only"
          accept=".pdf,.eml,.txt,application/pdf,message/rfc822,text/plain"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelected(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="upload-btn"
          disabled={isExtractingFile}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload PDF / Email
        </button>
      </div>

      <label htmlFor="source-text-input" className="sr-only">
        Text, PDF content, or email to summarize
      </label>
      <textarea
        ref={textareaRef}
        id="source-text-input"
        className={`text-input${hasError ? ' has-error' : ''}`}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste or type an article, email thread (including Subject/From headers), or upload a PDF/EML file above..."
        aria-invalid={hasError}
        aria-describedby="input-meta-info input-error-msg"
      />

      <div id="input-meta-info" className="input-meta">
        <span className={`word-counter${isOverLimit ? ' over-limit' : ''}`}>
          {wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'} ·{' '}
          {charCount.toLocaleString()} {charCount === 1 ? 'character' : 'characters'}
        </span>
      </div>

      {validationError && (
        <div id="input-error-msg" className="inline-error" role="alert">
          {validationError}
        </div>
      )}
    </div>
  );
}
