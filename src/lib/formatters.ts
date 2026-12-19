export const MAX_RESUME_BYTES = 10 * 1024 * 1024; // 10 MB

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateClientResumeFile(file: File): string | null {
  const lower = file.name.toLowerCase().trim();
  const isPdf = lower.endsWith('.pdf');
  const isDocx = lower.endsWith('.docx');

  if (!isPdf && !isDocx) {
    return 'Unsupported file type. Please upload a PDF (.pdf) or Word (.docx) file.';
  }

  if (file.size === 0) {
    return 'This file appears to be empty. Please choose a valid resume file.';
  }

  if (file.size > MAX_RESUME_BYTES) {
    return 'File is too large. Please upload a resume under 10 MB.';
  }

  return null;
}
