"""Resume parsing utilities for PDF and DOCX files with temporary-file cleanup."""

from __future__ import annotations

import io
import os
import tempfile
from typing import Tuple

from docx import Document
from pypdf import PdfReader

MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB
PDF_SIGNATURE = b"%PDF-"
ZIP_SIGNATURE = b"PK\x03\x04"


class ResumeParseError(ValueError):
    """Raised when an uploaded resume cannot be validated or parsed."""


def validate_file_header(filename: str, raw_bytes: bytes) -> str:
    """Validate extension, size, and magic bytes. Returns 'PDF' or 'DOCX'."""
    lower = filename.lower().strip()

    if not raw_bytes:
        raise ResumeParseError("The uploaded file is empty. Please choose a valid resume.")

    if len(raw_bytes) > MAX_FILE_BYTES:
        raise ResumeParseError("File exceeds the 10 MB limit. Please upload a smaller resume.")

    if lower.endswith(".pdf"):
        if not raw_bytes.startswith(PDF_SIGNATURE):
            raise ResumeParseError("Invalid PDF file header. Please upload a genuine .pdf resume.")
        return "PDF"

    if lower.endswith(".docx"):
        if not raw_bytes.startswith(ZIP_SIGNATURE):
            raise ResumeParseError("Invalid DOCX file header. Please upload a genuine .docx resume.")
        return "DOCX"

    raise ResumeParseError("Unsupported file type. Please upload a PDF (.pdf) or Word (.docx) file.")


def extract_text_from_pdf(raw_bytes: bytes) -> str:
    """Extract text from a PDF file using pypdf and a cleaned-up temp file fallback."""
    reader = PdfReader(io.BytesIO(raw_bytes))
    if reader.is_encrypted:
        raise ResumeParseError("This PDF is password-protected. Please upload an unlocked copy.")

    pages: list[str] = []
    for page in reader.pages:
        content = page.extract_text() or ""
        if content.strip():
            pages.append(content)
    return "\n".join(pages).strip()


def extract_text_from_docx(raw_bytes: bytes) -> str:
    """Extract paragraphs and table text from a DOCX file via an isolated temp file."""
    temp_path: str | None = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".docx", delete=False) as tmp:
            tmp.write(raw_bytes)
            temp_path = tmp.name

        document = Document(temp_path)
        chunks: list[str] = []

        for paragraph in document.paragraphs:
            if paragraph.text.strip():
                chunks.append(paragraph.text.strip())

        for table in document.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    chunks.append(row_text)

        return "\n".join(chunks).strip()
    finally:
        # Guarantee temporary file cleanup even if parsing raises an exception
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass


def parse_resume(filename: str, raw_bytes: bytes) -> Tuple[str, str]:
    """Validate and extract readable text from an uploaded PDF or DOCX resume.

    Returns:
        Tuple of (extracted_text, file_type) where file_type is 'PDF' or 'DOCX'.
    """
    file_type = validate_file_header(filename, raw_bytes)

    try:
        text = extract_text_from_pdf(raw_bytes) if file_type == "PDF" else extract_text_from_docx(raw_bytes)
    except ResumeParseError:
        raise
    except Exception as exc:
        raise ResumeParseError(
            f"Could not read the {file_type} document. Confirm the file is not corrupted."
        ) from exc

    cleaned = text.replace("\x00", "").strip()
    if len(cleaned) < 25:
        if file_type == "PDF":
            raise ResumeParseError(
                "No readable text was found in this PDF. If it is a scanned image, export a text-based PDF or upload a DOCX file."
            )
        raise ResumeParseError(
            "No readable text was found in this DOCX file. Make sure the document is not empty."
        )

    return cleaned, file_type
