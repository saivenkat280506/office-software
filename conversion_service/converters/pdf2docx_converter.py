"""
High-fidelity PDF to DOCX converter powered by pdf2docx (PyMuPDF + python-docx).
The most popular open-source PDF-to-Word layout reconstruction library on GitHub.
"""
import os
import time
from typing import List, Optional

from .base import BaseConverter, ExecutionReport
from ..models import ConversionOptions


class Pdf2DocxConverter(BaseConverter):
    """
    Invokes the pdf2docx engine for layout, table, text style, and image extraction.
    """

    def __init__(self):
        try:
            import pdf2docx
            self._available = True
        except ImportError:
            self._available = False

    def is_available(self) -> bool:
        return self._available

    def convert(
        self,
        input_path: str,
        output_docx_path: str,
        options: ConversionOptions,
        **kwargs
    ) -> ExecutionReport:
        start_time = time.time()
        warnings: List[str] = []
        errors: List[str] = []

        if not self.is_available():
            return ExecutionReport(
                success=False,
                method_name="pdf2docx",
                errors=["pdf2docx package is not installed in the Python environment."],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason="pdf2docx_not_installed"
            )

        try:
            from pdf2docx import Converter

            # pdf2docx 0.5.x reconstructs a span by joining rawdict character
            # strings. PyMuPDF synthesizes spaces for get_text('text'), but
            # rawdict omits them when the PDF encodes word spacing as TJ
            # positioning adjustments. Restore those word boundaries from the
            # measured glyph boxes before pdf2docx writes runs to DOCX.
            from .pdf_text_spacing import restore_pdf2docx_word_spacing
            restore_pdf2docx_word_spacing()

            os.makedirs(os.path.dirname(os.path.abspath(output_docx_path)), exist_ok=True)

            cv = Converter(input_path, password=options.password)
            cv.convert(output_docx_path)
            cv.close()

            if not os.path.exists(output_docx_path) or os.path.getsize(output_docx_path) == 0:
                raise RuntimeError("pdf2docx produced an empty or missing output file.")

            exec_time = (time.time() - start_time) * 1000
            return ExecutionReport(
                success=True,
                method_name="pdf2docx",
                output_docx_path=output_docx_path,
                warnings=warnings,
                errors=[],
                execution_time_ms=exec_time,
                stdout="pdf2docx conversion successful."
            )
        except Exception as e:
            exec_time = (time.time() - start_time) * 1000
            errors.append(f"pdf2docx error: {str(e)}")
            return ExecutionReport(
                success=False,
                method_name="pdf2docx",
                warnings=warnings,
                errors=errors,
                execution_time_ms=exec_time,
                fallback_recommended=True,
                fallback_reason=f"pdf2docx_failed: {str(e)}"
            )
