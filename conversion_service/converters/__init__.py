"""
Converter execution module. Contains engines for Pandoc, LibreOffice headless,
Tesseract OCR, and DOCX passthrough.
"""
from .base import BaseConverter, ExecutionReport
from .pandoc_converter import PandocConverter
from .libreoffice_converter import LibreOfficeConverter
from .ocr_converter import OcrConverter
from .passthrough_converter import PassthroughConverter
from .pdf2docx_converter import Pdf2DocxConverter

__all__ = [
    "BaseConverter",
    "ExecutionReport",
    "PandocConverter",
    "LibreOfficeConverter",
    "OcrConverter",
    "PassthroughConverter",
    "Pdf2DocxConverter",
]
