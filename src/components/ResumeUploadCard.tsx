import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, FileText, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { formatFileSize, validateClientResumeFile } from '../lib/formatters';

interface ResumeUploadCardProps {
  file: File | null;
  error: string | null;
  disabled?: boolean;
  onFileSelect: (file: File) => void;
  onFileRemove: () => void;
  onValidationError: (message: string) => void;
}

export function ResumeUploadCard({
  file,
  error,
  disabled = false,
  onFileSelect,
  onFileRemove,
  onValidationError,
}: ResumeUploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleCandidateFile = (candidate: File | undefined) => {
    if (!candidate || disabled) return;
    const validationError = validateClientResumeFile(candidate);
    if (validationError) {
      onValidationError(validationError);
      return;
    }
    onFileSelect(candidate);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    handleCandidateFile(selected);
    // Reset input value so re-selecting the same file triggers onChange
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0];
    handleCandidateFile(dropped);
  };

  const triggerPicker = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  const fileExtension = file?.name.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF';

  return (
    <section
      aria-labelledby="upload-resume-heading"
      className="flex flex-col rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80"
    >
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <div>
          <h2
            id="upload-resume-heading"
            className="font-display text-lg font-semibold tracking-tight text-slate-900"
          >
            Upload Your Resume
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Upload your latest resume in PDF or DOCX format.
          </p>
        </div>
        <span className="shrink-0 text-xs font-medium text-slate-400">
          Max 10 MB
        </span>
      </div>

      <input
        ref={inputRef}
        id="resume-file-input"
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        disabled={disabled}
        onChange={handleInputChange}
        tabIndex={-1}
        aria-hidden="true"
      />

      {!file ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-200 ${
            isDragging
              ? 'border-blue-500 bg-blue-50/70'
              : error
              ? 'border-red-300 bg-red-50/40'
              : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/30'
          }`}
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-800">
            Drag and drop your resume here
          </p>
          <p id="resume-upload-helper" className="mt-1 text-xs text-slate-500">
            Supports selectable PDF (.pdf) and Word (.docx) documents
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={triggerPicker}
            className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-white px-5 py-2 text-sm font-medium text-slate-800 shadow-xs ring-1 ring-slate-300 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-50"
          >
            Choose File
          </button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-5">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900" title={file.name}>
                {file.name}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-medium text-slate-700">{fileExtension}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatFileSize(file.size)}</span>
                <span aria-hidden="true">·</span>
                <span>Ready to analyze</span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200/80">
            <button
              type="button"
              disabled={disabled}
              onClick={triggerPicker}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Replace File
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onFileRemove}
              aria-label={`Remove ${file.name}`}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          id="resume-upload-error"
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
