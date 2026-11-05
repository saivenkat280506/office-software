"""
Passthrough converter for native DOCX and DOTX documents.
Validates OpenXML structural integrity and passes document through without conversion.
"""
import os
import shutil
import time
from typing import List
import docx

from .base import BaseConverter, ExecutionReport
from ..models import ConversionOptions


class PassthroughConverter(BaseConverter):
    """
    Validates DOCX/DOTX document and passes it through directly.
    """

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

        try:
            # Validate document opens cleanly
            doc = docx.Document(input_path)
            para_count = len(doc.paragraphs)
            table_count = len(doc.tables)

            if para_count == 0 and table_count == 0:
                warnings.append("Document has 0 paragraphs and 0 tables (empty document)")

            # Copy to destination
            os.makedirs(os.path.dirname(os.path.abspath(output_docx_path)), exist_ok=True)
            shutil.copy2(input_path, output_docx_path)

            return ExecutionReport(
                success=True,
                method_name="passthrough",
                output_docx_path=output_docx_path,
                warnings=warnings,
                errors=[],
                execution_time_ms=(time.time() - start_time) * 1000,
            )

        except Exception as e:
            return ExecutionReport(
                success=False,
                method_name="passthrough",
                errors=[f"Corrupt or invalid DOCX document: {str(e)}"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=False
            )
