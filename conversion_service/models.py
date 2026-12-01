"""
Data models and schemas for the Document Conversion Engine.
"""
from enum import Enum
from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field
import datetime


class FileFormat(str, Enum):
    PDF_TEXT = "pdf_text"
    PDF_SCANNED = "pdf_scanned"
    DOCX = "docx"
    DOTX = "dotx"
    MARKDOWN = "markdown"
    HTML = "html"
    ODT = "odt"
    RTF = "rtf"
    LATEX = "latex"
    TXT = "txt"
    UNKNOWN = "unknown"


class ConversionMethod(str, Enum):
    PANDOC = "pandoc"
    LIBREOFFICE_HEADLESS = "libreoffice_headless"
    OCR_TESSERACT = "ocr_tesseract"
    PASSTHROUGH = "passthrough"
    FALLBACK_PANDOC = "fallback_pandoc"
    PDF2DOCX = "pdf2docx"
    RTF_NATIVE = "rtf_native"
    MANUAL_REVIEW = "manual_review"


class DocumentMetadata(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    subject: Optional[str] = None
    keywords: Optional[List[str]] = None
    creator: Optional[str] = None
    creation_date: Optional[str] = None
    modification_date: Optional[str] = None


class PreservedElements(BaseModel):
    paragraphs: int = 0
    headings: int = 0
    tables: int = 0
    images: int = 0
    formulas: int = 0
    metadata_fields: int = 0
    lists: int = 0


class SourceAnalysis(BaseModel):
    detected_format: FileFormat
    mime_type: Optional[str] = None
    encoding: str = "utf-8"
    is_encrypted: bool = False
    is_scanned: bool = False
    page_count: int = 0
    word_count: int = 0
    character_count: int = 0
    extracted_images_count: int = 0
    detected_tables_count: int = 0
    detected_headings_count: int = 0
    has_math: bool = False
    has_multi_column: bool = False
    has_rtl_or_complex_script: bool = False
    fonts: List[str] = Field(default_factory=list)
    metadata: DocumentMetadata = Field(default_factory=DocumentMetadata)
    alignment_hints: Dict[str, str] = Field(default_factory=dict)


class TargetAnalysis(BaseModel):
    paragraph_count: int = 0
    heading_count: int = 0
    table_count: int = 0
    image_count: int = 0
    word_count: int = 0
    has_unresolved_placeholders: bool = False
    unresolved_placeholders: List[str] = Field(default_factory=list)


class FidelityReport(BaseModel):
    source_format: str
    conversion_method: str
    fallback_triggered: bool = False
    fidelity_score: float = Field(..., ge=0.0, le=100.0, description="Overall fidelity score from 0 to 100")
    preserved_elements: PreservedElements = Field(default_factory=PreservedElements)
    approximations_or_dropped: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    needs_manual_review: bool = False
    manual_review_reason: Optional[str] = None
    metadata_preserved: DocumentMetadata = Field(default_factory=DocumentMetadata)
    processing_time_ms: float = 0.0
    timestamp: str = Field(default_factory=lambda: datetime.datetime.now(datetime.timezone.utc).isoformat())


class ConversionResult(BaseModel):
    success: bool
    docx_path: Optional[str] = None
    report: FidelityReport
    error_message: Optional[str] = None


class ConversionOptions(BaseModel):
    format_hint: Optional[str] = None
    password: Optional[str] = None
    timeout_seconds: int = 60
    ocr_language: str = "eng"
    relink_images: bool = True
    rebuild_text_tables: bool = True
    normalize_headings: bool = True
    cleanup_blank_paragraphs: bool = True
    min_fidelity_threshold: float = 60.0
