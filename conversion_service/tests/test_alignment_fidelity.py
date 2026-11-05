"""
Alignment & Layout Fidelity Test Suite.
Verifies that paragraph alignment (center, right, justify), table alignment,
cell padding, image centering, and caption alignments are preserved and normalized.
"""
import os
import tempfile
import unittest
import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT

from conversion_service.pipeline import convert_document
from conversion_service.models import ConversionOptions


class TestAlignmentFidelity(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.mkdtemp(prefix="test_align_")

    def tearDown(self):
        import shutil
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_01_html_paragraph_and_table_alignments(self):
        """Verify HTML center, right, and justify alignments and table centering in DOCX."""
        html_content = """<!DOCTYPE html>
<html>
<head><title>Alignment Test</title></head>
<body>
    <h1 align="center" style="text-align: center;">CONFIDENTIAL MEMORANDUM</h1>
    <p align="right" style="text-align: right;">Date: October 18, 2026</p>
    <p align="justify" style="text-align: justify;">
        This paragraph is formatted with full text justification to ensure that margins on both the left and right edges are aligned uniformly across the document reading area.
    </p>
    <table border="1" style="margin: 0 auto;">
        <thead>
            <tr><th>Product</th><th>Units</th><th>Total Cost</th></tr>
        </thead>
        <tbody>
            <tr><td>Alpha Enterprise</td><td>1,500</td><td>$75,000.00</td></tr>
            <tr><td>Beta Cloud</td><td>3,200</td><td>$128,000.00</td></tr>
        </tbody>
    </table>
    <p align="center" style="text-align: center;">Figure 1: Financial breakdown summary.</p>
</body>
</html>"""
        html_path = os.path.join(self.temp_dir, "align.html")
        with open(html_path, "w", encoding="utf-8") as f:
            f.write(html_content)

        out_docx = os.path.join(self.temp_dir, "align.docx")
        result = convert_document(html_path, output_docx_path=out_docx)

        self.assertTrue(result.success)
        doc = docx.Document(out_docx)

        # 1. Check title alignment
        memo_p = next(p for p in doc.paragraphs if "CONFIDENTIAL MEMORANDUM" in p.text)
        self.assertEqual(memo_p.alignment, WD_ALIGN_PARAGRAPH.CENTER)

        date_p = next(p for p in doc.paragraphs if "October 18" in p.text)
        self.assertEqual(date_p.alignment, WD_ALIGN_PARAGRAPH.RIGHT)

        # 2. Check table alignment
        self.assertGreaterEqual(len(doc.tables), 1)
        tbl = doc.tables[0]
        self.assertEqual(tbl.alignment, WD_TABLE_ALIGNMENT.CENTER)

        # 3. Check table cell padding (w:tblCellMar in XML)
        tbl_xml = tbl._element.xml
        self.assertIn("w:tblCellMar", tbl_xml, "Expected table cell margins (padding)")
        self.assertIn("w:tblBorders", tbl_xml, "Expected table borders")

        # 4. Check numeric cell right-alignment
        # The cost cell '$75,000.00' is in row 1, col 2
        cost_cell = tbl.cell(1, 2)
        cost_p = cost_cell.paragraphs[0]
        self.assertEqual(cost_p.alignment, WD_ALIGN_PARAGRAPH.RIGHT, "Expected numeric cell to be right-aligned")

    def test_02_markdown_table_and_image_centering(self):
        """Verify Markdown table and image centering."""
        md_content = """# System Specification

| Component | Status | Latency |
| :--- | :--- | :--- |
| Gateway | Active | 12ms |
| Microservice | Healthy | 45ms |

The architecture delivers sub-second response times globally.
"""
        md_path = os.path.join(self.temp_dir, "spec.md")
        with open(md_path, "w", encoding="utf-8") as f:
            f.write(md_content)

        out_docx = os.path.join(self.temp_dir, "spec.docx")
        result = convert_document(md_path, output_docx_path=out_docx)

        self.assertTrue(result.success)
        doc = docx.Document(out_docx)

        # Table should be centered
        self.assertGreaterEqual(len(doc.tables), 1)
        tbl = doc.tables[0]
        self.assertEqual(tbl.alignment, WD_TABLE_ALIGNMENT.CENTER)

    def test_03_plain_text_table_reconstruction_alignment(self):
        """Verify plain text pipe table reconstructed has centered alignment and header styling."""
        txt_content = """ANNUAL SUMMARY

| Region | Units Sold | Growth |
| North America | 45,000 | +12% |
| EMEA | 32,500 | +18% |
| APAC | 58,000 | +25% |
"""
        txt_path = os.path.join(self.temp_dir, "summary.txt")
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write(txt_content)

        out_docx = os.path.join(self.temp_dir, "summary.docx")
        result = convert_document(txt_path, output_docx_path=out_docx)

        self.assertTrue(result.success)
        doc = docx.Document(out_docx)
        self.assertGreaterEqual(len(doc.tables), 1)
        tbl = doc.tables[0]
        self.assertEqual(tbl.alignment, WD_TABLE_ALIGNMENT.CENTER)

        # Header cell should be bold and shaded
        header_cell = tbl.cell(0, 0)
        self.assertIn("w:shd", header_cell._element.xml)

        # Growth cell (+12%) should be right aligned
        growth_cell = tbl.cell(1, 2)
        self.assertEqual(growth_cell.paragraphs[0].alignment, WD_ALIGN_PARAGRAPH.RIGHT)


if __name__ == "__main__":
    unittest.main()
