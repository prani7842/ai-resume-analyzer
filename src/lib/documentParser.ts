import mammoth from 'mammoth';
import { extractText } from 'unpdf';

export type SupportedResumeType = 'PDF' | 'DOCX';

export interface ParsedResumeDocument {
  text: string;
  fileType: SupportedResumeType;
}

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04]; // PK..

function hasMagicBytes(buffer: Buffer, signature: number[]): boolean {
  if (buffer.length < signature.length) return false;
  return signature.every((byte, idx) => buffer[idx] === byte);
}

export function detectValidResumeType(
  fileName: string,
  mimeType: string,
  buffer: Buffer
): SupportedResumeType | null {
  const lower = fileName.toLowerCase().trim();

  if (lower.endsWith('.pdf')) {
    const validMime =
      mimeType === 'application/pdf' ||
      mimeType === 'application/x-pdf' ||
      mimeType === 'application/octet-stream' ||
      mimeType === '';
    if (validMime && hasMagicBytes(buffer, PDF_MAGIC)) {
      return 'PDF';
    }
    return null;
  }

  if (lower.endsWith('.docx')) {
    const validMime =
      mimeType ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      mimeType === 'application/zip' ||
      mimeType === 'application/octet-stream' ||
      mimeType === '';
    if (validMime && hasMagicBytes(buffer, ZIP_MAGIC)) {
      return 'DOCX';
    }
    return null;
  }

  return null;
}

export async function parseResumeBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<ParsedResumeDocument> {
  const fileType = detectValidResumeType(fileName, mimeType, buffer);

  if (!fileType) {
    throw new Error(
      'Invalid file format. Please upload a genuine PDF (.pdf) or Word (.docx) resume document.'
    );
  }

  let rawText = '';

  if (fileType === 'PDF') {
    const uint8 = new Uint8Array(
      buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
    );
    const result = await extractText(uint8, { mergePages: true });
    rawText = Array.isArray(result.text) ? result.text.join('\n') : String(result.text ?? '');
  } else {
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value ?? '';
  }

  const normalized = rawText.replace(/\u0000/g, '').trim();

  if (normalized.length < 25) {
    throw new Error(
      fileType === 'PDF'
        ? 'Could not extract readable text from this PDF. If it is a scanned image PDF, export a text-based PDF or upload a DOCX file instead.'
        : 'Could not extract readable text from this DOCX file. Make sure the document contains selectable text and is not empty.'
    );
  }

  return { text: normalized, fileType };
}
