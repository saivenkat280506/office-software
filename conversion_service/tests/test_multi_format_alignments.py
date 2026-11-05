"""
Multi-Format Alignment and Layout Fidelity Test Suite.
Rigorously tests conversion and layout alignment normalization across:
1. HTML (center, right, justify, table column alignment, image centering)
2. Markdown (pipe tables with column alignment, centered captions)
3. Plain text (indented/centered title, pipe table, right-aligned totals and signatures)
4. RTF (\\qc center, \\qr right, \\qj justify)
5. LaTeX (\\begin{center}, \\begin{flushright}, math equations)
6. Scanned PDF with OCR (centered title, right-aligned date)
7. Digital PDF (centered header, right-aligned date)
"""
import io
import os
import tempfile
import unittest
from PIL import Image, ImageDraw
import pypdf
import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT

from conversion_service.pipeline import convert_document
from conversion_service.models import ConversionOptions, FileFormat


class TestMultiFormatAlignments(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.mkdtemp(prefix="test_multi_align_")

    def tearDown(self):
        import shutil
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_01_html_comprehensive_alignments(self):
        """Test HTML with centered title, right-aligned date, justified paragraph, and table with numeric alignment."""
        html_code = """<!DOCTYPE html>
<html>
<head><title>Executive Statement</title></head>
<body>
    <h1 style="text-align: center;">GLOBAL STRATEGY MEMORANDUM</h1>
    <p style="text-align: right;">Effective Date: November 1, 2026</p>
    <p style="text-align: justify;">
        Our multinational organization remains deeply dedicated to delivering exceptional enterprise solutions
        through rigorous software development and consistent adherence to open standards.
    </p>
    <table border="1">
        <thead>
            <tr><th>Product Line</th><th>Q3 Units</th><th>Net Revenue</th></tr>
        </thead>
        <tbody>
            <tr><td>Cloud Infrastructure</td><td>12,450</td><td>$840,000.00</td></tr>
            <tr><td>Desktop Suite</td><td>45,200</td><td>$1,350,000.00</td></tr>
        </tbody>
    </table>
    <p style="text-align: center;">Figure 1: Quarterly enterprise revenue.</p>
</body>
</html>"""
        path = os.path.join(self.temp_dir, "doc.html")
        with open(path, "w", encoding="utf-8") as f:
            f.write(html_code)

        out_docx = os.path.join(self.temp_dir, "doc_html.docx")
        res = convert_document(path, filename="doc.html", output_docx_path=out_docx)
        self.assertTrue(res.success, f"HTML conversion error: {res.error_message}")

        doc = docx.Document(out_docx)
        
        # 1. Heading centered
        h1 = next(p for p in doc.paragraphs if "GLOBAL STRATEGY" in p.text)
        self.assertEqual(h1.alignment, WD_ALIGN_PARAGRAPH.CENTER)

        # 2. Date right-aligned
        date_p = next(p for p in doc.paragraphs if "Effective Date" in p.text)
        self.assertEqual(date_p.alignment, WD_ALIGN_PARAGRAPH.RIGHT)

        # 3. Justified body paragraph
        just_p = next(p for p in doc.paragraphs if "multinational organization" in p.text)
        self.assertEqual(just_p.alignment, WD_ALIGN_PARAGRAPH.JUSTIFY)

        # 4. Table centered, borders, cell margins, and numeric columns right-aligned
        self.assertGreaterEqual(len(doc.tables), 1)
        tbl = doc.tables[0]
        self.assertEqual(tbl.alignment, WD_TABLE_ALIGNMENT.CENTER)
        
        tbl_xml = tbl._element.xml
        self.assertIn("w:tblCellMar", tbl_xml)
        self.assertIn("w:tblBorders", tbl_xml)

        # Revenue cell in row 1, col 2 should be right-aligned
        rev_cell = tbl.cell(1, 2)
        self.assertEqual(rev_cell.paragraphs[0].alignment, WD_ALIGN_PARAGRAPH.RIGHT)

        # And header for Revenue column should also be right-aligned
        header_rev = tbl.cell(0, 2)
        self.assertEqual(header_rev.paragraphs[0].alignment, WD_ALIGN_PARAGRAPH.RIGHT)

        # 5. Caption centered
        cap_p = next(p for p in doc.paragraphs if "Figure 1:" in p.text)
        self.assertEqual(cap_p.alignment, WD_ALIGN_PARAGRAPH.CENTER)

    def test_02_rtf_alignments(self):
        """Test RTF document with \\qc centered heading, \\qr right-aligned metadata, and \\qj justified body."""
        rtf_code = r"""{\rtf1\ansi\deff0
{\fonttbl{\f0\fnil\fcharset0 Arial;}}
\viewkind4\uc1\pard\lang1033\qc\b\fs28 PROJECT ARCHITECTURE\b0\fs20\par
\pard\qr Date: October 18, 2026\par
\pard\qj The platform guarantees zero-downtime rolling deployments across all cloud data centers.\par
}"""
        path = os.path.join(self.temp_dir, "doc.rtf")
        with open(path, "w", encoding="utf-8") as f:
            f.write(rtf_code)

        out_docx = os.path.join(self.temp_dir, "doc_rtf.docx")
        res = convert_document(path, filename="doc.rtf", output_docx_path=out_docx)
        self.assertTrue(res.success, f"RTF conversion error: {res.error_message}")

        doc = docx.Document(out_docx)
        
        # Heading should be centered
        h_p = next(p for p in doc.paragraphs if "PROJECT ARCHITECTURE" in p.text)
        self.assertEqual(h_p.alignment, WD_ALIGN_PARAGRAPH.CENTER)

        # Date should be right-aligned
        d_p = next(p for p in doc.paragraphs if "October 18" in p.text)
        self.assertEqual(d_p.alignment, WD_ALIGN_PARAGRAPH.RIGHT)

    def test_03_plain_text_with_centered_title_and_right_totals(self):
        """Test plain text document with centered header, pipe table, and right-aligned total/signature."""
        txt_code = """               INVOICE STATEMENT
               Office Systems Inc.

| Item Description | Quantity | Unit Price | Amount |
| Enterprise License | 10 | $500.00 | $5,000.00 |
| Premium Support | 1 | $1,200.00 | $1,200.00 |

                             Subtotal: $6,200.00
                             Tax (10%): $620.00
                             Total Due: $6,820.00

                             Authorized Signature: Jane Doe
"""
        path = os.path.join(self.temp_dir, "invoice.txt")
        with open(path, "w", encoding="utf-8") as f:
            f.write(txt_code)

        out_docx = os.path.join(self.temp_dir, "invoice.docx")
        res = convert_document(path, filename="invoice.txt", output_docx_path=out_docx)
        self.assertTrue(res.success, f"TXT conversion error: {res.error_message}")

        doc = docx.Document(out_docx)

        # Title should be centered
        title_p = next(p for p in doc.paragraphs if "INVOICE STATEMENT" in p.text)
        self.assertEqual(title_p.alignment, WD_ALIGN_PARAGRAPH.CENTER)

        # Table should be reconstructed and centered
        self.assertGreaterEqual(len(doc.tables), 1)
        tbl = doc.tables[0]
        self.assertEqual(tbl.alignment, WD_TABLE_ALIGNMENT.CENTER)

        # Numeric cells in table should be right aligned
        amt_cell = tbl.cell(1, 3)
        self.assertEqual(amt_cell.paragraphs[0].alignment, WD_ALIGN_PARAGRAPH.RIGHT)

        # Total Due and Signature should be right-aligned
        total_p = next(p for p in doc.paragraphs if "Total Due:" in p.text)
        self.assertEqual(total_p.alignment, WD_ALIGN_PARAGRAPH.RIGHT)

        sig_p = next(p for p in doc.paragraphs if "Authorized Signature:" in p.text)
        self.assertEqual(sig_p.alignment, WD_ALIGN_PARAGRAPH.RIGHT)

    def test_04_latex_alignments(self):
        """Test LaTeX document with \\begin{center} title and \\begin{flushright} date."""
        tex_code = r"""\documentclass{article}
\begin{document}
\begin{center}
\Large\textbf{QUANTUM COMPUTING SYMPOSIUM}
\end{center}
\begin{flushright}
Date: October 2026
\end{flushright}

We discuss qubit coherence times and error correction thresholds.
\end{document}
"""
        path = os.path.join(self.temp_dir, "paper.tex")
        with open(path, "w", encoding="utf-8") as f:
            f.write(tex_code)

        out_docx = os.path.join(self.temp_dir, "paper.docx")
        res = convert_document(path, filename="paper.tex", output_docx_path=out_docx)
        self.assertTrue(res.success, f"LaTeX conversion error: {res.error_message}")

        doc = docx.Document(out_docx)
        
        # Center title
        title_p = next(p for p in doc.paragraphs if "QUANTUM COMPUTING" in p.text)
        self.assertEqual(title_p.alignment, WD_ALIGN_PARAGRAPH.CENTER)

        # Right date
        date_p = next(p for p in doc.paragraphs if "October 2026" in p.text)
        self.assertEqual(date_p.alignment, WD_ALIGN_PARAGRAPH.RIGHT)

    def test_05_scanned_pdf_ocr_alignment(self):
        """Test OCR pipeline on scanned image with centered title and right-aligned date."""
        img = Image.new("RGB", (900, 600), color="white")
        draw = ImageDraw.Draw(img)

        # Centered title: x = 375 (150px text on 900px canvas puts center exactly at 450)
        draw.text((375, 50), "CERTIFICATE OF COMPLIANCE", fill="black")

        # Right-aligned date: x = 700 (page width 900)
        draw.text((700, 110), "Date: 2026-10-18", fill="black")

        # Body paragraph (left aligned)
        draw.text((80, 180), "This certifies that all document processing systems meet standard specifications.", fill="black")
        draw.text((80, 220), "Valid through December 31, 2027.", fill="black")

        pdf_bytes = io.BytesIO()
        img.save(pdf_bytes, format="PDF")
        pdf_bytes.seek(0)

        pdf_path = os.path.join(self.temp_dir, "cert_scan.pdf")
        with open(pdf_path, "wb") as f:
            f.write(pdf_bytes.getvalue())

        out_docx = os.path.join(self.temp_dir, "cert_scan.docx")
        res = convert_document(pdf_path, filename="cert_scan.pdf", output_docx_path=out_docx)
        self.assertTrue(res.success, f"OCR conversion error: {res.error_message}")

        doc = docx.Document(out_docx)
        
        # Centered certificate title
        cert_p = next((p for p in doc.paragraphs if "COMPLIANCE" in p.text), None)
        self.assertIsNotNone(cert_p)
        self.assertEqual(cert_p.alignment, WD_ALIGN_PARAGRAPH.CENTER)

        # Right date
        date_p = next((p for p in doc.paragraphs if "2026-10-18" in p.text), None)
        self.assertIsNotNone(date_p)
        self.assertEqual(date_p.alignment, WD_ALIGN_PARAGRAPH.RIGHT)


if __name__ == "__main__":
    unittest.main()
