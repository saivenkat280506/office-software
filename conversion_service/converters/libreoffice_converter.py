"""
LibreOffice headless conversion engine for PDF (text-based), ODT, and RTF.
Runs soffice in isolated subprocesses with dedicated user profiles to prevent lockfile conflicts.
"""
import os
import re
import shutil
import subprocess
import tempfile
import time
import uuid
from typing import List, Optional

from .base import BaseConverter, ExecutionReport
from ..models import ConversionOptions, FileFormat


class LibreOfficeConverter(BaseConverter):
    """
    Invokes LibreOffice headless (`soffice`) for visual layout reconstruction.
    """

    def __init__(self, soffice_binary: Optional[str] = None):
        candidate_paths = [
            soffice_binary,
            shutil.which("soffice"),
            "/opt/homebrew/bin/soffice",
            "/Applications/LibreOffice.app/Contents/MacOS/soffice",
            "/usr/local/bin/soffice",
            "/usr/bin/soffice",
        ]
        self.soffice_bin = next((p for p in candidate_paths if p and os.path.exists(p)), None)

    def is_available(self) -> bool:
        if not self.soffice_bin or not os.path.exists(self.soffice_bin):
            return False
        if not os.access(self.soffice_bin, os.X_OK):
            return False
        # Homebrew installs a shim that simply execs the real binary. When the
        # app bundle is missing the shim still exists, so every conversion would
        # fail with "No output file produced" instead of using a fallback.
        try:
            with open(self.soffice_bin, "rb") as handle:
                head = handle.read(1024)
            if head.startswith(b"#!"):
                match = re.search(rb'exec\s+"([^"]+)"', head)
                if match and not os.path.exists(match.group(1).decode("utf-8", "replace")):
                    return False
        except OSError:
            return False
        return True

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

        if not self.is_available():
            return ExecutionReport(
                success=False,
                method_name="libreoffice_headless",
                errors=["LibreOffice (soffice) executable was not found on system PATH"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason="LibreOffice binary missing"
            )

        # Create isolated temporary user profile and temp outdir
        temp_dir = tempfile.mkdtemp(prefix="soffice_conv_")
        temp_profile = os.path.join(temp_dir, f"profile_{uuid.uuid4().hex[:8]}")
        os.makedirs(temp_profile, exist_ok=True)
        out_dir = os.path.join(temp_dir, "out")
        os.makedirs(out_dir, exist_ok=True)

        try:
            # Determine convert-to filter
            is_pdf = (source_format in (FileFormat.PDF_TEXT, FileFormat.PDF_SCANNED)) or input_path.lower().endswith(".pdf")
            filter_spec = "docx:writer_pdf_import" if is_pdf else "docx"

            profile_uri = f"file://{temp_profile}"
            cmd = [
                self.soffice_bin,
                "--headless",
                "--invisible",
                "--nologo",
                "--nodefault",
                "--nofirststartwizard",
                f"-env:UserInstallation={profile_uri}",
                "--convert-to", filter_spec,
                input_path,
                "--outdir", out_dir
            ]

            res = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=options.timeout_seconds
            )

            stdout_text = res.stdout
            stderr_text = res.stderr

            for line in (stdout_text + "\n" + stderr_text).splitlines():
                l_str = line.strip()
                if not l_str:
                    continue
                if "warning" in l_str.lower() or "substituted" in l_str.lower():
                    warnings.append(l_str)
                elif "error" in l_str.lower() or "failed" in l_str.lower():
                    errors.append(l_str)

            # Locate converted file in out_dir
            generated_files = [
                os.path.join(out_dir, f)
                for f in os.listdir(out_dir)
                if f.lower().endswith(".docx")
            ]

            if not generated_files:
                return ExecutionReport(
                    success=False,
                    method_name="libreoffice_headless",
                    warnings=warnings,
                    errors=errors or ["LibreOffice did not generate any .docx output file"],
                    execution_time_ms=(time.time() - start_time) * 1000,
                    stdout=stdout_text,
                    stderr=stderr_text,
                    fallback_recommended=True,
                    fallback_reason="No output file produced"
                )

            gen_file = generated_files[0]
            if os.path.getsize(gen_file) == 0:
                return ExecutionReport(
                    success=False,
                    method_name="libreoffice_headless",
                    warnings=warnings,
                    errors=["LibreOffice produced a 0-byte DOCX file"],
                    execution_time_ms=(time.time() - start_time) * 1000,
                    stdout=stdout_text,
                    stderr=stderr_text,
                    fallback_recommended=True,
                    fallback_reason="Zero byte output file"
                )

            # Move to target output_docx_path
            os.makedirs(os.path.dirname(os.path.abspath(output_docx_path)), exist_ok=True)
            shutil.copy2(gen_file, output_docx_path)

            return ExecutionReport(
                success=True,
                method_name="libreoffice_headless",
                output_docx_path=output_docx_path,
                warnings=warnings,
                errors=errors,
                execution_time_ms=(time.time() - start_time) * 1000,
                stdout=stdout_text,
                stderr=stderr_text,
            )

        except subprocess.TimeoutExpired:
            return ExecutionReport(
                success=False,
                method_name="libreoffice_headless",
                errors=[f"LibreOffice conversion timed out after {options.timeout_seconds}s"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason="Process timeout"
            )
        except Exception as e:
            return ExecutionReport(
                success=False,
                method_name="libreoffice_headless",
                errors=[f"LibreOffice conversion failed: {str(e)}"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason=str(e)
            )
        finally:
            # Clean up temp profile and files
            try:
                shutil.rmtree(temp_dir, ignore_errors=True)
            except Exception:
                pass
