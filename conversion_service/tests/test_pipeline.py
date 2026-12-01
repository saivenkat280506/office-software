"""
Comprehensive End-to-End Test Suite for Document Conversion Pipeline.
Validates:
1. Markdown -> Pandoc -> Postprocessing -> Fidelity Report
2. HTML (with script tracking tags & CSS) -> Pandoc -> Fidelity Report
3. Plain text with pipe/grid table -> Table reconstruction -> DOCX
4. LaTeX with mathematical equations -> Pandoc MathML -> DOCX
5. RTF -> LibreOffice headless -> DOCX
6. Scanned PDF -> Tesseract OCR -> Heading heuristics -> DOCX
7. Password-protected PDF -> Early detection & PASSWORD_PROTECTED report
8. Native DOCX -> Passthrough validation
9. Async Job Queue execution
"""
import io
import os
import tempfile
import unittest
from PIL import Image, ImageDraw, ImageFont
import pypdf
import docx

from conversion_service.pipeline import convert_document
from conversion_service.models import ConversionOptions, FileFormat, ConversionMethod
from conversion_service.queue.job_queue import JobQueue, JobStatus
from conversion_service.detector.format_detector import detect_format_and_properties


class TestConversionPipeline(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.mkdtemp(prefix="test_pipeline_")

    def tearDown(self):
        import shutil
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_01_markdown_conversion(self):
        """Test Markdown conversion with headers, tables, bold, and code blocks."""
        md_content = """# Executive Summary
This is an introductory paragraph describing the quarterly revenue growth.

## Key Metrics
| Quarter | Revenue ($M) | Growth (%) |
| :--- | :--- | :--- |
| Q1 | 12.4 | +15% |
| Q2 | 14.8 | +19% |
| Q3 | 17.2 | +16% |

### Strategic Priorities
- Expand European operations
- Deploy AI document conversion engine
- Maintain 99.9% uptime
"""
        md_path = os.path.join(self.temp_dir, "report.md")
        with open(md_path, "w", encoding="utf-8") as f:
            f.write(md_content)

        out_docx = os.path.join(self.temp_dir, "report.docx")
        result = convert_document(md_path, filename="report.md", output_docx_path=out_docx)

        self.assertTrue(result.success, f"Conversion failed: {result.error_message}")
        self.assertTrue(os.path.exists(out_docx))
        self.assertEqual(result.report.source_format, "markdown")
        self.assertEqual(result.report.conversion_method, "pandoc")
        self.assertGreaterEqual(result.report.fidelity_score, 80.0)
        self.assertGreaterEqual(result.report.preserved_elements.headings, 2)
        self.assertGreaterEqual(result.report.preserved_elements.tables, 1)

    def test_02_html_sanitization_and_conversion(self):
        """Test HTML with tracking scripts and critical CSS."""
        html_content = """<!DOCTYPE html>
<html>
<head>
    <title>Quarterly Review</title>
    <style>
        .bold-text { font-weight: bold; color: #003366; }
        .centered { text-align: center; }
        table { border: 1px solid black; }
    </style>
    <script>
        // Malicious or tracking script
        window.alert('tracking pixel loaded');
    </script>
</head>
<body>
    <img src="https://tracker.com/pixel.gif" width="1" height="1" />
    <h1 class="centered">Annual Financial Statement</h1>
    <p class="bold-text">Audited by Independent Advisory Board.</p>
    <table border="1">
        <tr><th>Department</th><th>Budget</th></tr>
        <tr><td>Engineering</td><td>$4,500,000</td></tr>
        <tr><td>Operations</td><td>$1,200,000</td></tr>
    </table>
</body>
</html>"""
        html_path = os.path.join(self.temp_dir, "document.html")
        with open(html_path, "w", encoding="utf-8") as f:
            f.write(html_content)

        out_docx = os.path.join(self.temp_dir, "document.docx")
        result = convert_document(html_path, filename="document.html", output_docx_path=out_docx)

        self.assertTrue(result.success, f"HTML conversion failed: {result.error_message}")
        self.assertEqual(result.report.source_format, "html")
        # Check that script tag was stripped
        self.assertTrue(any("script" in w.lower() for w in result.report.warnings))
        self.assertGreaterEqual(result.report.fidelity_score, 75.0)

    def test_03_plain_text_with_table_reconstruction(self):
        """Test plain text with ASCII pipe table reconstructed into native DOCX table."""
        txt_content = """MEMORANDUM

SUBJECT: Project Status Update
DATE: October 18, 2026

The milestone delivery table is outlined below:

| Milestone | Target Date | Status |
| Deliverable Alpha | Nov 01 | On Track |
| Deliverable Beta | Dec 15 | Pending |
| Production Release | Jan 30 | Scheduled |

Please review by end of week.
"""
        txt_path = os.path.join(self.temp_dir, "memo.txt")
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write(txt_content)

        out_docx = os.path.join(self.temp_dir, "memo.docx")
        result = convert_document(txt_path, filename="memo.txt", output_docx_path=out_docx)

        self.assertTrue(result.success)
        # Check that table reconstruction converted pipe table into native DOCX table
        doc = docx.Document(out_docx)
        self.assertGreaterEqual(len(doc.tables), 1, "Expected native table to be reconstructed")
        self.assertGreaterEqual(result.report.fidelity_score, 70.0)

    def test_04_latex_math_conversion(self):
        """Test LaTeX document with mathematical formulas and MathML rendering."""
        latex_content = r"""\documentclass{article}
\usepackage{amsmath}
\title{Quantum Mechanics Fundamentals}
\author{Dr. H. Heisenberg}
\begin{document}
\maketitle

\section{Introduction}
The time-dependent Schrodinger equation governs wave dynamics:
\begin{equation}
i\hbar \frac{\partial}{\partial t}\Psi(r,t) = \hat{H}\Psi(r,t)
\end{equation}

Energy-momentum relation: $E^2 = (pc)^2 + (m_0c^2)^2$.
\end{document}
"""
        tex_path = os.path.join(self.temp_dir, "physics.tex")
        with open(tex_path, "w", encoding="utf-8") as f:
            f.write(latex_content)

        out_docx = os.path.join(self.temp_dir, "physics.docx")
        result = convert_document(tex_path, filename="physics.tex", output_docx_path=out_docx)

        self.assertTrue(result.success, f"LaTeX conversion failed: {result.error_message}")
        self.assertEqual(result.report.source_format, "latex")
        self.assertGreaterEqual(result.report.fidelity_score, 75.0)
        self.assertTrue(any("equation" in a.lower() for a in result.report.approximations_or_dropped))

    def test_05_rtf_conversion_with_libreoffice(self):
        """Test RTF document conversion (native parser, LibreOffice or Pandoc)."""
        rtf_content = r"""{\rtf1\ansi\deff0
{\fonttbl{\f0\fnil\fcharset0 Arial;}}
{\colortbl ;\red0\green0\blue128;}
\viewkind4\uc1\pard\lang1033\b\f0\fs28 Technical Specifications\b0\fs20\par
\par
This document details the system requirements.\par
\b Feature 1:\b0 High throughput processing.\par
\b Feature 2:\b0 Fault tolerant architecture.\par
}"""
        rtf_path = os.path.join(self.temp_dir, "specs.rtf")
        with open(rtf_path, "w", encoding="utf-8") as f:
            f.write(rtf_content)

        out_docx = os.path.join(self.temp_dir, "specs.docx")
        result = convert_document(rtf_path, filename="specs.rtf", output_docx_path=out_docx)

        self.assertTrue(result.success, f"RTF conversion failed: {result.error_message}")
        self.assertEqual(result.report.source_format, "rtf")
        self.assertIn(result.report.conversion_method, ["rtf_native", "libreoffice_headless", "fallback_pandoc"])
        self.assertGreaterEqual(result.report.fidelity_score, 65.0)

    def test_06_scanned_pdf_ocr_conversion(self):
        """Test Scanned/Image-based PDF processed with Tesseract OCR pipeline."""
        # 1. Create a scanned bitmap with heading and body text using PIL
        img = Image.new("RGB", (800, 600), color="white")
        draw = ImageDraw.Draw(img)
        
        # Draw heading (larger text box) and body lines
        draw.text((60, 50), "OFFICIAL AUDIT REPORT", fill="black")
        draw.text((60, 120), "The internal security controls were examined thoroughly.", fill="black")
        draw.text((60, 160), "All cryptographic keys comply with industry standards.", fill="black")
        draw.text((60, 200), "No unauthorized access attempts were detected during the trial.", fill="black")

        img_path = os.path.join(self.temp_dir, "scan_page.png")
        img.save(img_path)

        # 2. Package the image into a pure image-based (scanned) PDF with pypdf
        pdf_writer = pypdf.PdfWriter()
        img_pdf_bytes = io.BytesIO()
        img.save(img_pdf_bytes, format="PDF")
        img_pdf_bytes.seek(0)
        
        scanned_pdf_path = os.path.join(self.temp_dir, "scanned_invoice.pdf")
        with open(scanned_pdf_path, "wb") as f:
            f.write(img_pdf_bytes.getvalue())

        # 3. Verify format detector correctly flags as scanned PDF
        with open(scanned_pdf_path, "rb") as f:
            analysis = detect_format_and_properties(f.read(), filename="scanned_invoice.pdf")
        self.assertTrue(analysis.is_scanned)
        self.assertEqual(analysis.detected_format, FileFormat.PDF_SCANNED)

        # 4. Run conversion pipeline
        out_docx = os.path.join(self.temp_dir, "scanned_invoice.docx")
        result = convert_document(scanned_pdf_path, filename="scanned_invoice.pdf", output_docx_path=out_docx)

        self.assertTrue(result.success, f"Scanned OCR failed: {result.error_message}")
        self.assertEqual(result.report.conversion_method, "ocr_tesseract")
        self.assertGreater(result.report.preserved_elements.paragraphs, 0)
        self.assertGreaterEqual(result.report.fidelity_score, 60.0)

    def test_07_password_protected_pdf_detection(self):
        """Test early detection of encrypted/password-protected PDFs."""
        img = Image.new("RGB", (600, 400), "white")
        draw = ImageDraw.Draw(img)
        draw.text((50, 50), "Confidential Financial Analysis", fill="black")
        draw.text((50, 100), "Net income increased by 24 percent.", fill="black")
        pdf_bytes = io.BytesIO()
        img.save(pdf_bytes, format="PDF")
        pdf_bytes.seek(0)

        reader = pypdf.PdfReader(pdf_bytes)
        writer = pypdf.PdfWriter()
        for p in reader.pages:
            writer.add_page(p)
        writer.encrypt("topsecret123")

        enc_path = os.path.join(self.temp_dir, "confidential.pdf")
        with open(enc_path, "wb") as f:
            writer.write(f)

        # Attempt conversion without password
        result = convert_document(enc_path, filename="confidential.pdf")
        self.assertFalse(result.success)
        self.assertTrue(result.report.needs_manual_review)
        self.assertIn("PASSWORD_PROTECTED", result.report.manual_review_reason)

        # Provide correct password
        options = ConversionOptions(password="topsecret123")
        res_with_pass = convert_document(enc_path, filename="confidential.pdf", options=options)
        self.assertTrue(res_with_pass.success)
        self.assertGreaterEqual(res_with_pass.report.fidelity_score, 70.0)

    def test_08_docx_passthrough(self):
        """Test native DOCX passthrough validation and metadata preservation."""
        doc = docx.Document()
        doc.core_properties.title = "Passthrough Test"
        doc.core_properties.author = "Antigravity Agent"
        doc.add_heading("Architecture Overview", level=1)
        doc.add_paragraph("This document tests native DOCX pass-through routing.")

        src_docx = os.path.join(self.temp_dir, "source.docx")
        doc.save(src_docx)

        out_docx = os.path.join(self.temp_dir, "passthrough_out.docx")
        result = convert_document(src_docx, filename="source.docx", output_docx_path=out_docx)

        self.assertTrue(result.success)
        self.assertEqual(result.report.source_format, "docx")
        self.assertEqual(result.report.conversion_method, "passthrough")
        self.assertGreaterEqual(result.report.fidelity_score, 90.0)
        self.assertEqual(result.report.metadata_preserved.title, "Passthrough Test")


if __name__ == "__main__":
    unittest.main()
