"""
Conversion Pipeline Orchestrator.
Coordinates:
Stage 1: Input Detection
Stage 2: Pre-processing
Stage 3: Conversion Routing & Execution (with isolated timeouts & fallback logic)
Stage 4: Post-processing / Cleanup
Stage 5: Validation & Fidelity Score Assessment
Stage 6: Output & Report Generation
"""
import os
import shutil
import tempfile
import time
from typing import Optional, Union

from .models import (
    FileFormat,
    ConversionMethod,
    ConversionOptions,
    ConversionResult,
    FidelityReport,
    PreservedElements,
    DocumentMetadata,
)
from .detector.format_detector import detect_format_and_properties
from .preprocessing.encoding import normalize_encoding
from .preprocessing.html_cleaner import clean_and_inline_html
from .preprocessing.pdf_preprocessor import preprocess_pdf, ExtractedPdfAssets
from .preprocessing.latex_preprocessor import preprocess_latex

from .converters.pandoc_converter import PandocConverter
from .converters.libreoffice_converter import LibreOfficeConverter
from .converters.ocr_converter import OcrConverter
from .converters.passthrough_converter import PassthroughConverter
from .converters.pdf2docx_converter import Pdf2DocxConverter
from .converters.rtf_converter import RtfConverter
from .converters.base import ExecutionReport

from .postprocessing.docx_cleanup import postprocess_docx
from .validation.validator import validate_docx


WORK_DIR_PREFIX = "conv_pipe_"


def _safe_filename(filename: Optional[str]) -> str:
    """Reduces a client-supplied name to a bare file name (no directories)."""
    name = os.path.basename((filename or "").replace("\\", "/").replace("\x00", ""))
    return name if name not in ("", ".", "..") else "document"


def _prune_work_dir(work_dir: str, keep_path: Optional[str]) -> None:
    """Removes the pipeline's scratch files, keeping only the finished output.

    The work dir used to be left behind on every call. The output may live in
    it (so callers can read it), so only the other files are removed; a dir
    with nothing left to keep is deleted entirely.
    """
    keep = os.path.abspath(keep_path) if keep_path else None
    if not (keep and os.path.isfile(keep) and os.path.dirname(keep) == os.path.abspath(work_dir)):
        shutil.rmtree(work_dir, ignore_errors=True)
        return
    for entry in os.listdir(work_dir):
        full = os.path.join(work_dir, entry)
        if os.path.abspath(full) == keep:
            continue
        if os.path.isdir(full) and not os.path.islink(full):
            shutil.rmtree(full, ignore_errors=True)
        else:
            try:
                os.remove(full)
            except OSError:
                pass


class ConversionPipeline:
    """
    Main document conversion pipeline.
    """

    def __init__(self):
        self.pandoc_converter = PandocConverter()
        self.libreoffice_converter = LibreOfficeConverter()
        self.ocr_converter = OcrConverter()
        self.passthrough_converter = PassthroughConverter()
        self.pdf2docx_converter = Pdf2DocxConverter()
        self.rtf_converter = RtfConverter()

    def convert(
        self,
        input_source: Union[str, bytes],
        filename: str = "document",
        output_docx_path: Optional[str] = None,
        options: Optional[ConversionOptions] = None
    ) -> ConversionResult:
        """
        Executes the full document conversion pipeline.
        
        Args:
            input_source: File path (str) or raw document bytes (bytes).
            filename: Original file name or hint.
            output_docx_path: Target path for the output .docx (optional, created if None).
            options: Conversion configuration options.
        """
        start_time = time.time()
        options = options or ConversionOptions()
        work_dir = tempfile.mkdtemp(prefix=WORK_DIR_PREFIX)
        # The name comes from an upload or a caller: never let it steer a path.
        filename = _safe_filename(filename)
        extracted_pdf_assets: Optional[ExtractedPdfAssets] = None

        try:
            # 1. Resolve raw bytes and source path
            if isinstance(input_source, str):
                if not os.path.exists(input_source):
                    return ConversionResult(
                        success=False,
                        error_message=f"Source file not found at: {input_source}",
                        report=FidelityReport(
                            source_format="unknown",
                            conversion_method="none",
                            fidelity_score=0.0,
                            needs_manual_review=True,
                            manual_review_reason="File not found"
                        )
                    )
                with open(input_source, "rb") as f:
                    file_bytes = f.read()
                filename = filename or os.path.basename(input_source)
            else:
                file_bytes = input_source

            if not file_bytes:
                return ConversionResult(
                    success=False,
                    error_message="Input file is empty (0 bytes)",
                    report=FidelityReport(
                        source_format="unknown",
                        conversion_method="none",
                        fidelity_score=0.0,
                        needs_manual_review=True,
                        manual_review_reason="Zero byte input file"
                    )
                )

            # Determine final output path
            if not output_docx_path:
                base_name = os.path.splitext(filename)[0] or "converted"
                output_docx_path = os.path.join(work_dir, f"{base_name}.docx")
            os.makedirs(os.path.dirname(os.path.abspath(output_docx_path)), exist_ok=True)

            # --- STAGE 1: INPUT DETECTION ---
            source_analysis = detect_format_and_properties(
                file_bytes=file_bytes,
                filename=filename,
                format_hint=options.format_hint,
                password=options.password
            )

            # Check password-protected PDF
            if source_analysis.is_encrypted:
                return ConversionResult(
                    success=False,
                    error_message="Document is password protected. Please provide a valid password.",
                    report=FidelityReport(
                        source_format=source_analysis.detected_format.value,
                        conversion_method="none",
                        fidelity_score=0.0,
                        needs_manual_review=True,
                        manual_review_reason="PASSWORD_PROTECTED: Password required to decrypt document.",
                        warnings=["Document is encrypted with a password"]
                    )
                )

            # If PDF was password-protected and successfully decrypted, unwrap encryption for downstream engines
            if options.password and (source_analysis.detected_format in (FileFormat.PDF_TEXT, FileFormat.PDF_SCANNED) or file_bytes.startswith(b"%PDF-")):
                try:
                    import io
                    import pypdf
                    dec_reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                    if dec_reader.is_encrypted and dec_reader.decrypt(options.password) != 0:
                        dec_writer = pypdf.PdfWriter()
                        for p in dec_reader.pages:
                            dec_writer.add_page(p)
                        dec_buf = io.BytesIO()
                        dec_writer.write(dec_buf)
                        file_bytes = dec_buf.getvalue()
                except Exception:
                    pass

            # --- STAGE 2: PRE-PROCESSING ---
            preprocessed_input_path = os.path.join(work_dir, f"source_{filename}")
            warnings_accumulated: list[str] = []
            approximations_accumulated: list[str] = []

            if source_analysis.detected_format in (
                FileFormat.MARKDOWN, FileFormat.HTML, FileFormat.LATEX, FileFormat.TXT
            ):
                # Normalize text encoding to UTF-8
                utf8_bytes, detected_enc = normalize_encoding(file_bytes)
                if detected_enc != "utf-8":
                    warnings_accumulated.append(f"Source encoding '{detected_enc}' normalized to UTF-8")

                if source_analysis.detected_format == FileFormat.HTML:
                    html_str = utf8_bytes.decode("utf-8", errors="replace")
                    cleaned_html, html_warnings = clean_and_inline_html(html_str)
                    warnings_accumulated.extend(html_warnings)
                    utf8_bytes = cleaned_html.encode("utf-8")

                elif source_analysis.detected_format == FileFormat.LATEX:
                    tex_str = utf8_bytes.decode("utf-8", errors="replace")
                    norm_tex, form_count, tex_warn = preprocess_latex(tex_str)
                    warnings_accumulated.extend(tex_warn)
                    source_analysis.has_math = (form_count > 0)
                    utf8_bytes = norm_tex.encode("utf-8")

                elif source_analysis.detected_format == FileFormat.TXT:
                    txt_str = utf8_bytes.decode("utf-8", errors="replace")
                    import re
                    lines = txt_str.splitlines()
                    new_lines = []
                    i = 0
                    while i < len(lines):
                        line = lines[i]
                        s_line = line.strip()
                        # If pipe table row, preserve as-is and insert header delimiter if needed
                        if s_line.startswith("|") and s_line.endswith("|"):
                            new_lines.append(s_line)
                            if i + 1 < len(lines):
                                next_line = lines[i + 1].strip()
                                if next_line.startswith("|") and not re.match(r"^\|(\s*:?-+:?\s*\|)+$", next_line):
                                    cols = s_line.count("|") - 1
                                    delim = "|" + " --- |" * cols
                                    new_lines.append(delim)
                        else:
                            # Strip leading indentation so Pandoc doesn't treat as an indented code block
                            new_lines.append(s_line)
                            # If non-empty line followed by non-empty short line (e.g. metadata/totals), add blank line for distinct paragraphs
                            if s_line and i + 1 < len(lines):
                                nxt = lines[i + 1].strip()
                                if nxt and not (nxt.startswith("|") and nxt.endswith("|")):
                                    new_lines.append("")
                        i += 1
                    utf8_bytes = "\n".join(new_lines).encode("utf-8")

                with open(preprocessed_input_path, "wb") as f:
                    f.write(utf8_bytes)

            elif source_analysis.detected_format in (FileFormat.PDF_TEXT, FileFormat.PDF_SCANNED):
                with open(preprocessed_input_path, "wb") as f:
                    f.write(file_bytes)
                # Extract embedded images and fonts for potential re-linking
                extracted_pdf_assets = preprocess_pdf(file_bytes, password=options.password)
                if extracted_pdf_assets.metadata.title and not source_analysis.metadata.title:
                    source_analysis.metadata = extracted_pdf_assets.metadata
            else:
                # ODT, RTF, DOCX, DOTX
                with open(preprocessed_input_path, "wb") as f:
                    f.write(file_bytes)

            # --- STAGE 3: CONVERSION ROUTING & EXECUTION ---
            fallback_triggered = False
            conversion_method_used = ""
            exec_report: Optional[ExecutionReport] = None

            fmt = source_analysis.detected_format

            # Route 1: DOCX / DOTX -> Passthrough
            if fmt in (FileFormat.DOCX, FileFormat.DOTX):
                conversion_method_used = ConversionMethod.PASSTHROUGH.value
                exec_report = self.passthrough_converter.convert(
                    preprocessed_input_path, output_docx_path, options
                )

            # Route 2: Structured text formats -> Pandoc
            elif fmt in (FileFormat.MARKDOWN, FileFormat.HTML, FileFormat.LATEX, FileFormat.TXT):
                conversion_method_used = ConversionMethod.PANDOC.value
                exec_report = self.pandoc_converter.convert(
                    preprocessed_input_path, output_docx_path, options, source_format=fmt
                )

            # Route 3: Scanned PDF -> Tesseract OCR
            elif fmt == FileFormat.PDF_SCANNED:
                conversion_method_used = ConversionMethod.OCR_TESSERACT.value
                exec_report = self.ocr_converter.convert(
                    preprocessed_input_path, output_docx_path, options
                )

            # Route 4: Text-based PDF -> pdf2docx (industry standard layout reconstruction)
            elif fmt == FileFormat.PDF_TEXT:
                if self.pdf2docx_converter.is_available():
                    conversion_method_used = ConversionMethod.PDF2DOCX.value
                    exec_report = self.pdf2docx_converter.convert(
                        preprocessed_input_path, output_docx_path, options
                    )
                else:
                    exec_report = None

                # Fallback to LibreOffice headless if pdf2docx failed or not available
                if not exec_report or not exec_report.success or exec_report.fallback_recommended:
                    fallback_triggered = True
                    fallback_reason = (exec_report.fallback_reason if exec_report else "pdf2docx not available")
                    warnings_accumulated.append(f"Primary method (pdf2docx) failed/unavailable: {fallback_reason}. Retrying with LibreOffice...")
                    conversion_method_used = ConversionMethod.LIBREOFFICE_HEADLESS.value
                    exec_report = self.libreoffice_converter.convert(
                        preprocessed_input_path, output_docx_path, options, source_format=fmt
                    )

                    # Secondary fallback to OCR visual reconstructor
                    if not exec_report.success or exec_report.fallback_recommended:
                        warnings_accumulated.append(f"LibreOffice failed: {exec_report.fallback_reason}. Retrying with OCR layout reconstructor...")
                        conversion_method_used = "fallback_ocr_reconstructor"
                        exec_report = self.ocr_converter.convert(
                            preprocessed_input_path, output_docx_path, options
                        )

            # Route 5: ODT, RTF -> LibreOffice headless with Pandoc fallback
            elif fmt in (FileFormat.ODT, FileFormat.RTF):
                if fmt == FileFormat.RTF:
                    # Native RTF parser first: it keeps the paragraph alignment
                    # (\qc, \qr, \qj) that both LibreOffice and Pandoc drop.
                    conversion_method_used = ConversionMethod.RTF_NATIVE.value
                    exec_report = self.rtf_converter.convert(
                        preprocessed_input_path, output_docx_path, options, source_format=fmt
                    )
                    if exec_report.success and not exec_report.fallback_recommended:
                        pass
                    else:
                        fallback_triggered = True
                        fallback_reason = exec_report.fallback_reason or "Native RTF conversion failed"
                        warnings_accumulated.append(f"Primary method (rtf_native) failed: {fallback_reason}. Retrying with LibreOffice...")
                        conversion_method_used = ConversionMethod.LIBREOFFICE_HEADLESS.value
                        exec_report = self.libreoffice_converter.convert(
                            preprocessed_input_path, output_docx_path, options, source_format=fmt
                        )
                else:
                    conversion_method_used = ConversionMethod.LIBREOFFICE_HEADLESS.value
                    exec_report = self.libreoffice_converter.convert(
                        preprocessed_input_path, output_docx_path, options, source_format=fmt
                    )

                if not exec_report.success or exec_report.fallback_recommended:
                    fallback_triggered = True
                    fallback_reason = exec_report.fallback_reason or "LibreOffice conversion failed"
                    warnings_accumulated.append(f"Primary method ({conversion_method_used}) failed: {fallback_reason}. Retrying with Pandoc...")
                    conversion_method_used = ConversionMethod.FALLBACK_PANDOC.value
                    exec_report = self.pandoc_converter.convert(
                        preprocessed_input_path, output_docx_path, options, source_format=fmt
                    )

            # Default fallback for unknown formats
            else:
                conversion_method_used = ConversionMethod.PANDOC.value
                exec_report = self.pandoc_converter.convert(
                    preprocessed_input_path, output_docx_path, options, source_format=FileFormat.TXT
                )

            # Consolidate converter warnings & errors
            if exec_report:
                warnings_accumulated.extend(exec_report.warnings)
                if not exec_report.success:
                    return ConversionResult(
                        success=False,
                        error_message="; ".join(exec_report.errors),
                        report=FidelityReport(
                            source_format=fmt.value,
                            conversion_method=conversion_method_used,
                            fallback_triggered=fallback_triggered,
                            fidelity_score=0.0,
                            warnings=warnings_accumulated,
                            needs_manual_review=True,
                            manual_review_reason="All conversion engines failed to produce a valid DOCX: " + "; ".join(exec_report.errors)
                        )
                    )

            # --- STAGE 4: POST-PROCESSING / CLEANUP ---
            post_report = postprocess_docx(
                docx_path=output_docx_path,
                options=options,
                source_metadata=source_analysis.metadata,
                extracted_assets=extracted_pdf_assets,
                alignment_hints=source_analysis.alignment_hints
            )
            warnings_accumulated.extend(post_report.warnings)
            approximations_accumulated.extend(post_report.approximations)

            # --- STAGE 5: VALIDATION & FIDELITY ASSESSMENT ---
            validation = validate_docx(
                docx_path=output_docx_path,
                source_analysis=source_analysis,
                options=options
            )
            warnings_accumulated.extend(validation.warnings)
            approximations_accumulated.extend(validation.approximations_or_dropped)

            # --- STAGE 6: OUTPUT & FIDELITY REPORT GENERATION ---
            fidelity_report = FidelityReport(
                source_format=source_analysis.detected_format.value,
                conversion_method=conversion_method_used,
                fallback_triggered=fallback_triggered,
                fidelity_score=validation.fidelity_score,
                preserved_elements=validation.preserved_elements,
                approximations_or_dropped=list(dict.fromkeys(approximations_accumulated)),  # unique list
                warnings=list(dict.fromkeys(warnings_accumulated)),
                needs_manual_review=validation.needs_manual_review,
                manual_review_reason=validation.manual_review_reason,
                metadata_preserved=source_analysis.metadata,
                processing_time_ms=round((time.time() - start_time) * 1000, 2)
            )

            return ConversionResult(
                success=validation.is_valid,
                docx_path=output_docx_path,
                report=fidelity_report,
                error_message=None if validation.is_valid else validation.manual_review_reason
            )

        finally:
            if extracted_pdf_assets:
                extracted_pdf_assets.cleanup()
            _prune_work_dir(work_dir, output_docx_path)


def release_output(docx_path: Optional[str]) -> None:
    """Deletes the temp work dir that holds a pipeline-created output file."""
    if not docx_path:
        return
    parent = os.path.dirname(os.path.abspath(docx_path))
    if os.path.basename(parent).startswith(WORK_DIR_PREFIX):
        shutil.rmtree(parent, ignore_errors=True)


# Global pipeline instance for easy import
_default_pipeline = ConversionPipeline()


def convert_document(
    input_source: Union[str, bytes],
    filename: str = "document",
    output_docx_path: Optional[str] = None,
    options: Optional[ConversionOptions] = None
) -> ConversionResult:
    """
    Convenience functional API to execute the document conversion pipeline.
    """
    return _default_pipeline.convert(
        input_source=input_source,
        filename=filename,
        output_docx_path=output_docx_path,
        options=options
    )
