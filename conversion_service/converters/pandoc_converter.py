"""
Pandoc conversion engine for structured text formats (Markdown, HTML, LaTeX, TXT).
Runs Pandoc CLI in isolated subprocesses with timeouts and warning parsing.
"""
import os
import re
import shutil
import subprocess
import time
from typing import List, Optional

from .base import BaseConverter, ExecutionReport
from ..models import ConversionOptions, FileFormat


class PandocConverter(BaseConverter):
    """
    Invokes Pandoc CLI to convert structured markup into Word DOCX.
    """

    FORMAT_MAP = {
        FileFormat.MARKDOWN: "gfm+pipe_tables+strikeout+task_lists-tex_math_dollars-tex_math_gfm",
        FileFormat.HTML: "html+raw_html",
        FileFormat.LATEX: "latex",
        FileFormat.TXT: "gfm+pipe_tables-tex_math_dollars-tex_math_gfm",
    }

    def __init__(self, pandoc_binary: Optional[str] = None):
        self.pandoc_bin = pandoc_binary or shutil.which("pandoc") or "/opt/homebrew/bin/pandoc"
        self._rtf_reader_supported: Optional[bool] = None

    def _supports_rtf_reader(self) -> bool:
        """Pandoc only gained an RTF reader in 3.0."""
        if self._rtf_reader_supported is not None:
            return self._rtf_reader_supported
        supported = False
        try:
            res = subprocess.run(
                [self.pandoc_bin, "--version"],
                capture_output=True, text=True, timeout=10
            )
            first_line = (res.stdout or "").splitlines()[0] if res.stdout else ""
            match = re.search(r"(\d+)\.(\d+)", first_line)
            if match:
                supported = int(match.group(1)) >= 3
        except Exception:
            supported = False
        self._rtf_reader_supported = supported
        return supported

    def convert(
        self,
        input_path: str,
        output_docx_path: str,
        options: ConversionOptions,
        source_format: Optional[FileFormat] = None,
        **kwargs
    ) -> ExecutionReport:
        start_time = time.time()
        warnings: List[str] = []
        errors: List[str] = []

        if not os.path.exists(self.pandoc_bin):
            return ExecutionReport(
                success=False,
                method_name="pandoc",
                errors=[f"Pandoc binary not found at '{self.pandoc_bin}'"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason="Pandoc binary missing"
            )

        # Determine Pandoc input format
        from_format = "gfm-tex_math_dollars-tex_math_gfm"
        if source_format and source_format in self.FORMAT_MAP:
            from_format = self.FORMAT_MAP[source_format]
        elif source_format == FileFormat.RTF and self._supports_rtf_reader():
            from_format = "rtf"
        elif input_path.endswith(".md"):
            from_format = "gfm+pipe_tables+strikeout+task_lists-tex_math_dollars-tex_math_gfm"
        elif input_path.endswith((".html", ".htm")):
            from_format = "html+raw_html"
        elif input_path.endswith((".tex", ".latex")):
            from_format = "latex"
        elif input_path.endswith(".txt"):
            from_format = "gfm+pipe_tables-tex_math_dollars-tex_math_gfm"

        cmd = [
            self.pandoc_bin,
            input_path,
            "-f", from_format,
            "-t", "docx",
            "-o", output_docx_path,
            "--wrap=none",
            "--math-method=mathml",
        ]

        stdout_text = ""
        stderr_text = ""

        try:
            res = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=options.timeout_seconds
            )
            stdout_text = res.stdout
            stderr_text = res.stderr

            # Parse warnings from stderr
            for line in stderr_text.splitlines():
                line_str = line.strip()
                if not line_str:
                    continue
                if "[WARNING]" in line_str:
                    warnings.append(line_str)
                elif "Could not find image" in line_str:
                    warnings.append(f"Image reference missing: {line_str}")
                elif "font" in line_str.lower() and "substituted" in line_str.lower():
                    warnings.append(line_str)
                elif res.returncode != 0:
                    errors.append(line_str)

            if res.returncode != 0:
                return ExecutionReport(
                    success=False,
                    method_name="pandoc",
                    warnings=warnings,
                    errors=errors or [f"Pandoc exited with non-zero code {res.returncode}"],
                    execution_time_ms=(time.time() - start_time) * 1000,
                    stdout=stdout_text,
                    stderr=stderr_text,
                    fallback_recommended=True,
                    fallback_reason=f"Pandoc execution error: {res.returncode}"
                )

            if not os.path.exists(output_docx_path) or os.path.getsize(output_docx_path) == 0:
                return ExecutionReport(
                    success=False,
                    method_name="pandoc",
                    warnings=warnings,
                    errors=["Pandoc reported success but output DOCX file is missing or empty"],
                    execution_time_ms=(time.time() - start_time) * 1000,
                    stdout=stdout_text,
                    stderr=stderr_text,
                    fallback_recommended=True,
                    fallback_reason="Output file empty or missing"
                )

            return ExecutionReport(
                success=True,
                method_name="pandoc",
                output_docx_path=output_docx_path,
                warnings=warnings,
                errors=[],
                execution_time_ms=(time.time() - start_time) * 1000,
                stdout=stdout_text,
                stderr=stderr_text,
            )

        except subprocess.TimeoutExpired:
            return ExecutionReport(
                success=False,
                method_name="pandoc",
                errors=[f"Pandoc process timed out after {options.timeout_seconds} seconds"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason="Process timeout"
            )
        except Exception as e:
            return ExecutionReport(
                success=False,
                method_name="pandoc",
                errors=[f"Pandoc execution exception: {str(e)}"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason=str(e)
            )
