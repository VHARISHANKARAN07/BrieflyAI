import type { SummaryFormat, SummaryLength } from '@briefly/shared';

export type SubmitStatus = 'idle' | 'loading' | 'success' | 'error';

interface SummaryControlsProps {
  length: SummaryLength;
  format: SummaryFormat;
  status: SubmitStatus;
  canSubmit: boolean;
  canClear: boolean;
  onLengthChange: (length: SummaryLength) => void;
  onFormatChange: (format: SummaryFormat) => void;
  onSummarize: () => void;
  onClear: () => void;
}

const LENGTH_OPTIONS: Array<{ value: SummaryLength; label: string }> = [
  { value: 'short', label: 'Short' },
  { value: 'medium', label: 'Medium' },
  { value: 'detailed', label: 'Detailed' },
];

const FORMAT_OPTIONS: Array<{ value: SummaryFormat; label: string }> = [
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'key_points', label: 'Key Points' },
];

function getSummarizeButtonLabel(status: SubmitStatus): string {
  switch (status) {
    case 'loading':
      return 'Summarizing…';
    case 'success':
      return 'Summarized';
    case 'error':
      return 'Retry Summarize';
    default:
      return 'Summarize';
  }
}

export function SummaryControls({
  length,
  format,
  status,
  canSubmit,
  canClear,
  onLengthChange,
  onFormatChange,
  onSummarize,
  onClear,
}: SummaryControlsProps) {
  const isLoading = status === 'loading';
  const buttonStateClass =
    status === 'success' ? ' is-success' : status === 'error' ? ' is-error' : '';

  return (
    <div className="controls-section">
      <div className="options-row">
        <fieldset className="option-fieldset" disabled={isLoading}>
          <legend className="option-legend">Summary Length</legend>
          <div className="segmented-group" role="radiogroup" aria-label="Summary Length">
            {LENGTH_OPTIONS.map((opt) => {
              const id = `length-${opt.value}`;
              return (
                <div key={opt.value} className="segmented-option">
                  <input
                    type="radio"
                    id={id}
                    name="summary-length"
                    value={opt.value}
                    checked={length === opt.value}
                    onChange={() => onLengthChange(opt.value)}
                  />
                  <label htmlFor={id}>{opt.label}</label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="option-fieldset" disabled={isLoading}>
          <legend className="option-legend">Output Format</legend>
          <div className="segmented-group" role="radiogroup" aria-label="Output Format">
            {FORMAT_OPTIONS.map((opt) => {
              const id = `format-${opt.value}`;
              return (
                <div key={opt.value} className="segmented-option">
                  <input
                    type="radio"
                    id={id}
                    name="summary-format"
                    value={opt.value}
                    checked={format === opt.value}
                    onChange={() => onFormatChange(opt.value)}
                  />
                  <label htmlFor={id}>{opt.label}</label>
                </div>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="actions-row">
        <button
          type="button"
          className={`btn btn-primary${buttonStateClass}`}
          disabled={!canSubmit || isLoading}
          onClick={onSummarize}
          aria-busy={isLoading}
        >
          {getSummarizeButtonLabel(status)}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={!canClear || isLoading}
          onClick={onClear}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
