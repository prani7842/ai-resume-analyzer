import { AlertCircle } from 'lucide-react';

interface JobDescriptionCardProps {
  value: string;
  error: string | null;
  disabled?: boolean;
  onChange: (value: string) => void;
}

const MAX_LENGTH = 40000;

export function JobDescriptionCard({
  value,
  error,
  disabled = false,
  onChange,
}: JobDescriptionCardProps) {
  const charCount = value.length;
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <section
      aria-labelledby="job-description-label"
      className="flex flex-col rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80"
    >
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <div>
          <label
            id="job-description-label"
            htmlFor="job-description-textarea"
            className="font-display text-lg font-semibold tracking-tight text-slate-900"
          >
            Paste Job Description
          </label>
          <p className="mt-1 text-sm text-slate-500">
            Include responsibilities, required skills, and qualifications.
          </p>
        </div>
      </div>

      <textarea
        id="job-description-textarea"
        value={value}
        disabled={disabled}
        maxLength={MAX_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste the complete job description here, including responsibilities, required skills, qualifications, and experience..."
        rows={8}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'jd-error-message' : 'jd-character-count'}
        className={`min-h-[210px] w-full flex-1 resize-y rounded-xl border bg-slate-50/50 px-4 py-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 disabled:opacity-60 ${
          error
            ? 'border-red-300 focus:border-red-400 focus:ring-red-200'
            : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
        }`}
      />

      <div
        id="jd-character-count"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"
      >
        <div className="flex items-center gap-2 font-mono tabular-nums">
          <span>{charCount.toLocaleString()} characters</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>{wordCount.toLocaleString()} words</span>
        </div>
        <span className="font-mono tabular-nums text-slate-400">
          Limit {MAX_LENGTH.toLocaleString()}
        </span>
      </div>

      {error && (
        <div
          id="jd-error-message"
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-800 ring-1 ring-red-200/70"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
