"""
OCR Conversion Engine for scanned/image-based PDFs.
Extracts high-resolution page bitmaps, runs Tesseract OCR with layout/font-size
heuristics for headings and columns, and reconstructs a structured Word document.
"""
import os
import shutil
import time
from typing import List, Dict, Optional, Any
from PIL import Image
import pytesseract
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH

import pypdfium2 as pdfium
from .base import BaseConverter, ExecutionReport
from ..models import ConversionOptions, FileFormat


class OcrConverter(BaseConverter):
    """
    Renders scanned PDF pages, runs Tesseract OCR, detects columns & headings via
    font-size heuristics, and builds an editable DOCX.
    """

    def __init__(self, tesseract_cmd: Optional[str] = None):
        tess = tesseract_cmd or shutil.which("tesseract") or "/opt/homebrew/bin/tesseract"
        if tess and os.path.exists(tess):
            pytesseract.pytesseract.tesseract_cmd = tess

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
            pdf = pdfium.PdfDocument(input_path)
        except Exception as e:
            return ExecutionReport(
                success=False,
                method_name="ocr_tesseract",
                errors=[f"Failed to open PDF with PDFium: {str(e)}"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason=str(e)
            )

        num_pages = len(pdf)
        if num_pages == 0:
            return ExecutionReport(
                success=False,
                method_name="ocr_tesseract",
                errors=["PDF contains 0 pages"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True
            )

        doc = docx.Document()
        
        # Configure standard 1-inch margins
        for section in doc.sections:
            section.top_margin = Inches(1)
            section.bottom_margin = Inches(1)
            section.left_margin = Inches(1)
            section.right_margin = Inches(1)

        total_words = 0
        low_confidence_words = 0
        detected_headings = 0

        try:
            for page_idx in range(num_pages):
                page = pdf[page_idx]
                width_pt, height_pt = page.get_size()

                # Render page to PIL image at 2.0 scale (~150-200 DPI)
                pil_image = page.render(scale=2.0).to_pil()

                # Run Tesseract with data output for bounding boxes and font height heuristics
                try:
                    data = pytesseract.image_to_data(
                        pil_image,
                        lang=options.ocr_language,
                        output_type=pytesseract.Output.DICT
                    )
                except Exception as tess_err:
                    warnings.append(f"Tesseract OCR failed on page {page_idx + 1}: {str(tess_err)}")
                    continue

                # Parse lines and blocks
                n_boxes = len(data["text"])
                lines_by_block: Dict[int, Dict[int, List[Dict[str, Any]]]] = {}
                line_heights: List[int] = []

                for i in range(n_boxes):
                    text = data["text"][i].strip()
                    if not text:
                        continue
                    
                    conf = float(data["conf"][i]) if data["conf"][i] != "-1" else 0.0
                    total_words += 1
                    if conf < 45.0:
                        low_confidence_words += 1

                    block_num = data["block_num"][i]
                    line_num = data["line_num"][i]
                    box_h = data["height"][i]
                    box_w = data["width"][i]
                    box_l = data["left"][i]
                    box_t = data["top"][i]

                    line_heights.append(box_h)

                    if block_num not in lines_by_block:
                        lines_by_block[block_num] = {}
                    if line_num not in lines_by_block[block_num]:
                        lines_by_block[block_num][line_num] = []

                    lines_by_block[block_num][line_num].append({
                        "text": text,
                        "left": box_l,
                        "top": box_t,
                        "width": box_w,
                        "height": box_h,
                        "conf": conf
                    })

                # Compute baseline median height for body text
                median_height = 16.0
                if line_heights:
                    sorted_h = sorted(line_heights)
                    median_height = sorted_h[len(sorted_h) // 2]
                median_height = max(median_height, 10.0)

                # Column detection & sorting for proper reading order
                # Separate blocks into left and right columns if multi-column layout is detected
                mid_x = pil_image.width / 2.0
                margin = pil_image.width * 0.06

                left_col_blocks = []
                right_col_blocks = []
                full_width_blocks = []

                for b_num, lines in lines_by_block.items():
                    all_lefts = [w["left"] for l_num, words in lines.items() for w in words]
                    all_rights = [w["left"] + w["width"] for l_num, words in lines.items() for w in words]
                    if not all_lefts:
                        continue
                    min_l = min(all_lefts)
                    max_r = max(all_rights)
                    center = (min_l + max_r) / 2.0

                    if max_r < mid_x + margin:
                        left_col_blocks.append((min(w["top"] for l_num, words in lines.items() for w in words), b_num))
                    elif min_l > mid_x - margin:
                        right_col_blocks.append((min(w["top"] for l_num, words in lines.items() for w in words), b_num))
                    else:
                        full_width_blocks.append((min(w["top"] for l_num, words in lines.items() for w in words), b_num))

                # Check if multi-column layout exists on this page
                if len(left_col_blocks) >= 2 and len(right_col_blocks) >= 2:
                    warnings.append(f"Page {page_idx + 1}: Multi-column layout detected; linearizing column reading order")
                    ordered_blocks = [b[1] for b in sorted(full_width_blocks)] + \
                                     [b[1] for b in sorted(left_col_blocks)] + \
                                     [b[1] for b in sorted(right_col_blocks)]
                else:
                    ordered_blocks = [b_num for b_num, _ in sorted(
                        [(b, min(w["top"] for l, words in lines.items() for w in words))
                         for b, lines in lines_by_block.items() if lines],
                        key=lambda x: x[1]
                    )]

                # Add page break between pages
                if page_idx > 0:
                    doc.add_page_break()

                # Emit paragraphs and headings into DOCX
                for b_num in ordered_blocks:
                    lines = lines_by_block.get(b_num, {})
                    sorted_lines = sorted(lines.keys())
                    
                    block_paragraphs: List[str] = []
                    for l_num in sorted_lines:
                        line_words = lines[l_num]
                        line_text = " ".join(w["text"] for w in line_words)
                        avg_h = sum(w["height"] for w in line_words) / max(len(line_words), 1)

                        # Heading heuristics via font-size ratio
                        h_ratio = avg_h / median_height
                        is_short = len(line_text) < 100

                        if h_ratio >= 1.6 and is_short:
                            # Heading 1
                            p = doc.add_heading(line_text, level=1)
                            detected_headings += 1
                        elif h_ratio >= 1.3 and is_short:
                            # Heading 2
                            p = doc.add_heading(line_text, level=2)
                            detected_headings += 1
                        elif h_ratio >= 1.15 and is_short:
                            # Heading 3
                            p = doc.add_heading(line_text, level=3)
                            detected_headings += 1
                        else:
                            # Regular body paragraph line
                            p = doc.add_paragraph(line_text)

                        # Detect horizontal layout alignment
                        line_min_x = min(w["left"] for w in line_words)
                        line_max_x = max(w["left"] + w["width"] for w in line_words)
                        line_w = line_max_x - line_min_x
                        line_center_x = (line_min_x + line_max_x) / 2.0
                        img_mid_x = pil_image.width / 2.0

                        if line_w < pil_image.width * 0.72 and abs(line_center_x - img_mid_x) < (pil_image.width * 0.08):
                            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                        elif line_w < pil_image.width * 0.60 and line_min_x > pil_image.width * 0.45 and line_max_x > pil_image.width * 0.82:
                            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT

            # Check low confidence ratio
            if total_words > 0:
                low_conf_ratio = low_confidence_words / total_words
                if low_conf_ratio > 0.35:
                    warnings.append(
                        f"High OCR uncertainty ({int(low_conf_ratio * 100)}% words with confidence < 45%). Manual review recommended."
                    )

            # Save DOCX
            os.makedirs(os.path.dirname(os.path.abspath(output_docx_path)), exist_ok=True)
            doc.save(output_docx_path)

            return ExecutionReport(
                success=True,
                method_name="ocr_tesseract",
                output_docx_path=output_docx_path,
                warnings=warnings,
                errors=errors,
                execution_time_ms=(time.time() - start_time) * 1000,
            )

        except Exception as e:
            return ExecutionReport(
                success=False,
                method_name="ocr_tesseract",
                errors=[f"OCR pipeline exception: {str(e)}"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason=str(e)
            )
        finally:
            pdf.close()
