"""
Document Conversion Engine for Word-Compatible Desktop/Web Applications.
Converts PDF (text & scanned), Markdown, HTML, ODT, RTF, LaTeX, and TXT into accurate DOCX files.
"""
from .models import (
    FileFormat,
    ConversionMethod,
    ConversionOptions,
    ConversionResult,
    FidelityReport,
    PreservedElements,
    DocumentMetadata,
    SourceAnalysis,
    TargetAnalysis,
)
from .pipeline import ConversionPipeline, convert_document
from .queue.job_queue import JobQueue, ConversionJob, JobStatus, get_job_queue

__all__ = [
    "FileFormat",
    "ConversionMethod",
    "ConversionOptions",
    "ConversionResult",
    "FidelityReport",
    "PreservedElements",
    "DocumentMetadata",
    "SourceAnalysis",
    "TargetAnalysis",
    "ConversionPipeline",
    "convert_document",
    "JobQueue",
    "ConversionJob",
    "JobStatus",
    "get_job_queue",
]
