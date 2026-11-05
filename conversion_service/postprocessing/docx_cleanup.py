"""
Post-processing and Cleanup engine for generated Word DOCX files.
Performs:
1. Removal of empty paragraphs and empty pages introduced during conversion.
2. Normalization of heading styles to consistent Word styles (Heading 1/2/3).
3. Re-linking of any source images dropped by the converter.
4. Reconstruction of plain text grids into genuine Word XML tables.
5. Injection of source document metadata into DOCX core properties.
6. RTL / complex script verification and bidi direction flags.
"""
import os
import re
from typing import List, Dict, Optional, Any
from dataclasses import dataclass, field
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

from ..models import DocumentMetadata, ConversionOptions
from ..preprocessing.pdf_preprocessor import ExtractedPdfAssets


@dataclass
class PostprocessingReport:
    removed_empty_paragraphs: int = 0
    normalized_headings: int = 0
    relinked_images: int = 0
    reconstructed_tables: int = 0
    injected_metadata_fields: int = 0
    warnings: List[str] = field(default_factory=list)
    approximations: List[str] = field(default_factory=list)


def _has_drawings_or_images(p) -> bool:
    """Check if paragraph element contains inline or floating drawings/images."""
    xml_str = p._element.xml
    return ("<w:drawing" in xml_str) or ("<w:pict" in xml_str) or ("<a:blip" in xml_str)


def _count_embedded_images(doc: docx.Document) -> int:
    """Count number of embedded images in the DOCX package."""
    count = 0
    for rel in doc.part.rels.values():
        if "image" in rel.target_ref.lower():
            count += 1
    return count


def _clean_empty_paragraphs(doc: docx.Document) -> int:
    """
    Collapses excessive consecutive empty paragraphs and removes trailing blanks.
    Preserves single spacing between sections.
    """
    removed = 0
    paragraphs = doc.paragraphs
    consecutive_empty = 0
    to_remove = []

    for p in paragraphs:
        text = p.text.strip()
        has_media = _has_drawings_or_images(p)

        if not text and not has_media:
            consecutive_empty += 1
            # If more than 1 consecutive blank paragraph, remove redundant one
            if consecutive_empty > 1:
                to_remove.append(p)
        else:
            consecutive_empty = 0

    # Also trim trailing empty paragraphs from end of document
    while paragraphs and not paragraphs[-1].text.strip() and not _has_drawings_or_images(paragraphs[-1]):
        to_remove.append(paragraphs[-1])
        paragraphs.pop()

    for p in to_remove:
        try:
            parent = p._element.getparent()
            if parent is not None:
                parent.remove(p._element)
                removed += 1
        except Exception:
            pass

    return removed


def _normalize_headings(doc: docx.Document) -> int:
    """
    Detects ad-hoc formatted headings (large bold text, fake heading styles)
    and maps them to genuine Word styles: Heading 1, Heading 2, Heading 3.
    """
    normalized = 0
    existing_styles = {s.name for s in doc.styles}

    for p in doc.paragraphs:
        style_name = (p.style.name or "").lower()
        text = p.text.strip()
        if not text or len(text) > 120 or text.endswith("."):
            continue

        # If already standard heading, skip
        if style_name in ("heading 1", "heading 2", "heading 3"):
            continue

        orig_align = None
        try:
            orig_align = p.alignment
        except Exception:
            pass

        # Check if style name suggests heading/title
        if "title" in style_name or "header 1" in style_name:
            if "Heading 1" in existing_styles:
                p.style = "Heading 1"
                if orig_align is not None:
                    p.alignment = orig_align
                normalized += 1
                continue
        elif "subtitle" in style_name or "header 2" in style_name:
            if "Heading 2" in existing_styles:
                p.style = "Heading 2"
                if orig_align is not None:
                    p.alignment = orig_align
                normalized += 1
                continue

        # Check run-level font size and boldness heuristics
        if p.runs:
            first_run = p.runs[0]
            font_size = first_run.font.size
            is_bold = first_run.bold

            size_pt = font_size.pt if font_size is not None else 11.0

            if size_pt >= 17.0 and "Heading 1" in existing_styles:
                p.style = "Heading 1"
                if orig_align is not None:
                    p.alignment = orig_align
                normalized += 1
            elif size_pt >= 14.0 and "Heading 2" in existing_styles:
                p.style = "Heading 2"
                if orig_align is not None:
                    p.alignment = orig_align
                normalized += 1
            elif size_pt >= 12.5 and is_bold and "Heading 3" in existing_styles:
                p.style = "Heading 3"
                if orig_align is not None:
                    p.alignment = orig_align
                normalized += 1

    return normalized


def _relink_missing_images(
    doc: docx.Document,
    extracted_assets: Optional[ExtractedPdfAssets]
) -> int:
    """
    Checks if source had images that were dropped by the converter.
    Re-embeds missing images cleanly into an 'Extracted Figures' section.
    """
    if not extracted_assets or not extracted_assets.images:
        return 0

    relinked = 0
    current_images_count = _count_embedded_images(doc)
    source_images_count = len(extracted_assets.images)

    # If the converter preserved all or more images, no need to re-link
    if current_images_count >= source_images_count:
        return 0

    missing_count = source_images_count - current_images_count
    
    # Add an appendix/figures section for dropped images
    p_section = doc.add_paragraph()
    p_section.add_run(f"\n--- Extracted Source Figures ({missing_count} recovered) ---").bold = True
    
    # Embed the missing images
    for img_asset in extracted_assets.images[current_images_count:]:
        if os.path.exists(img_asset.file_path):
            try:
                # Constrain max width to 5.5 inches for page margins
                doc.add_picture(img_asset.file_path, width=Inches(min(5.5, img_asset.width / 96.0 if img_asset.width > 0 else 5.0)))
                p_caption = doc.add_paragraph()
                p_caption.add_run(f"Figure (Page {img_asset.page_num})").italic = True
                p_caption.alignment = WD_ALIGN_PARAGRAPH.CENTER
                relinked += 1
            except Exception:
                pass

    return relinked


def _reconstruct_text_tables(doc: docx.Document) -> int:
    """
    Detects plain text grids (e.g. pipe tables, tab-separated grids, or ASCII box tables)
    and converts them back into real Word XML tables.
    """
    reconstructed = 0
    paragraphs = doc.paragraphs
    i = 0

    while i < len(paragraphs):
        p = paragraphs[i]
        line = p.text.strip()

        # Check for pipe table header: e.g. | col 1 | col 2 |
        is_pipe_table = line.startswith("|") and line.endswith("|") and line.count("|") >= 2
        is_tab_table = ("\t" in line) and len(line.split("\t")) >= 2

        if is_pipe_table or is_tab_table:
            # Collect consecutive table rows
            table_lines: List[str] = [line]
            table_paragraphs = [p]
            j = i + 1

            while j < len(paragraphs):
                next_p = paragraphs[j]
                next_line = next_p.text.strip()
                if is_pipe_table and next_line.startswith("|") and next_line.endswith("|"):
                    # Check for delimiter row: | --- | --- |
                    table_lines.append(next_line)
                    table_paragraphs.append(next_p)
                    j += 1
                elif is_tab_table and ("\t" in next_line) and len(next_line.split("\t")) == len(line.split("\t")):
                    table_lines.append(next_line)
                    table_paragraphs.append(next_p)
                    j += 1
                else:
                    break

            # If we collected 2 or more rows, convert to real DOCX table
            if len(table_lines) >= 2:
                rows_data = []
                for row_str in table_lines:
                    if is_pipe_table:
                        # Skip delimiter row: |---|---|
                        if re.match(r"^\|(\s*:?-+:?\s*\|)+$", row_str):
                            continue
                        cells = [c.strip() for c in row_str.strip("|").split("|")]
                    else:
                        cells = [c.strip() for c in row_str.split("\t")]
                    rows_data.append(cells)

                if rows_data:
                    n_rows = len(rows_data)
                    n_cols = max(len(r) for r in rows_data)

                    # Insert table right after the last paragraph of the grid
                    last_p = table_paragraphs[-1]
                    new_table = doc.add_table(rows=n_rows, cols=n_cols)
                    new_table.style = "Table Grid"

                    for r_idx, row in enumerate(rows_data):
                        for c_idx, cell_text in enumerate(row):
                            if c_idx < n_cols:
                                new_table.cell(r_idx, c_idx).text = cell_text

                    # Move the new table XML element to immediately follow last_p
                    last_p._element.addnext(new_table._element)

                    # Remove the original text paragraphs
                    for tp in table_paragraphs:
                        try:
                            tp._element.getparent().remove(tp._element)
                        except Exception:
                            pass

                    reconstructed += 1
                    i = j
                    continue

        i += 1

    return reconstructed


def _inject_metadata(doc: docx.Document, meta: DocumentMetadata) -> int:
    """
    Injects document metadata (Title, Author, Subject, Keywords) into DOCX core properties.
    """
    injected = 0
    props = doc.core_properties

    if meta.title:
        props.title = meta.title
        injected += 1
    if meta.author:
        props.author = meta.author
        injected += 1
    if meta.subject:
        props.subject = meta.subject
        injected += 1
    if meta.keywords:
        props.keywords = ", ".join(meta.keywords) if isinstance(meta.keywords, list) else str(meta.keywords)
        injected += 1
    if meta.creator:
        props.comments = f"Created via conversion pipeline. Source creator: {meta.creator}"
        injected += 1

    return injected


def _verify_and_flag_complex_scripts(doc: docx.Document, report: PostprocessingReport):
    """
    Checks for RTL or non-Latin scripts and sets bidi direction if needed.
    """
    rtl_pattern = re.compile(r"[\u0600-\u06FF\u0590-\u05FF]")
    has_rtl = False

    for p in doc.paragraphs:
        if rtl_pattern.search(p.text):
            has_rtl = True
            try:
                # Set paragraph bidi flag in Word OpenXML
                pPr = p._element.get_or_add_pPr()
                bidi = OxmlElement("w:bidi")
                pPr.append(bidi)
            except Exception:
                pass

    if has_rtl:
        report.approximations.append("Right-to-left (RTL) script detected: applied Word OpenXML bidi paragraph hints")


def _matches_alignment_hint(text: str, hint_snippet: str) -> bool:
    """Check if paragraph text matches alignment hint snippet."""
    s_norm = re.sub(r"[^\w\s]", "", hint_snippet).strip().lower()
    t_norm = re.sub(r"[^\w\s]", "", text).strip().lower()
    if not s_norm or not t_norm:
        return False
    return (
        s_norm == t_norm
        or s_norm.startswith(t_norm[:25])
        or t_norm.startswith(s_norm[:25])
        or (len(s_norm) >= 8 and s_norm in t_norm)
        or (len(t_norm) >= 8 and t_norm in s_norm)
    )


def _apply_alignment_hint(p, alignment_hints: Dict[str, str]) -> bool:
    p_text = " ".join(p.text.strip().lower().split())
    if not p_text:
        return False
    for hint_snippet, align_val in alignment_hints.items():
        if _matches_alignment_hint(p_text, hint_snippet):
            if align_val == "center":
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                return True
            elif align_val == "right":
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
                return True
            elif align_val == "justify":
                p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
                return True
    return False


def _normalize_alignments(
    doc: docx.Document,
    alignment_hints: Optional[Dict[str, str]] = None
) -> int:
    """
    Normalizes and fixes layout alignment across paragraphs, tables, and images:
    1. Matches and applies source paragraph alignment hints (center, right, justify) to paragraphs and cells.
    2. Centers all tables on page, sets cell margins (padding) and clean borders.
    3. Centers all image-containing paragraphs and figure captions.
    4. Formats table header cells (bold, slate shading) and aligns numeric data columns with matching headers.
    5. Centers title and subtitle paragraphs if appropriate.
    """
    fixed_count = 0
    alignment_hints = alignment_hints or {}

    # 0. Normalize non-standard LibreOffice OpenXML alignment attributes ('end' -> 'right', 'start' -> 'left')
    # LibreOffice outputs w:val="end" and "start", which crash python-docx's enum mapping
    for p in doc.paragraphs:
        pPr = p._element.find(qn("w:pPr"))
        if pPr is not None:
            jc = pPr.find(qn("w:jc"))
            if jc is not None:
                val = jc.get(qn("w:val"))
                if val == "end":
                    jc.set(qn("w:val"), "right")
                elif val == "start":
                    jc.set(qn("w:val"), "left")

    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    pPr = p._element.find(qn("w:pPr"))
                    if pPr is not None:
                        jc = pPr.find(qn("w:jc"))
                        if jc is not None:
                            val = jc.get(qn("w:val"))
                            if val == "end":
                                jc.set(qn("w:val"), "right")
                            elif val == "start":
                                jc.set(qn("w:val"), "left")

    # 1. Match and apply source alignment hints to document paragraphs
    if alignment_hints:
        for p in doc.paragraphs:
            if _apply_alignment_hint(p, alignment_hints):
                fixed_count += 1

    # 2. Image and caption alignment
    for i, p in enumerate(doc.paragraphs):
        if _has_drawings_or_images(p):
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            fixed_count += 1
            # Check if following paragraph is a caption
            if i + 1 < len(doc.paragraphs):
                next_p = doc.paragraphs[i + 1]
                t_lower = next_p.text.strip().lower()
                if t_lower.startswith(("figure", "fig.", "image", "table note", "source:")):
                    next_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    fixed_count += 1

        # Check titles & subtitles
        style_lower = (p.style.name or "").lower()
        if style_lower in ("title", "subtitle"):
            if p.alignment is None or p.alignment == WD_ALIGN_PARAGRAPH.LEFT:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                fixed_count += 1

    # 3. Table alignment & cell formatting
    for table in doc.tables:
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        fixed_count += 1

        # Set cell padding / margins (top: 120, bottom: 120, left: 160, right: 160 in twips)
        tblPr = table._element.xpath("w:tblPr")
        if tblPr:
            if not tblPr[0].xpath("w:tblCellMar"):
                tblCellMar = parse_xml(
                    f'<w:tblCellMar {nsdecls("w")}>'
                    f'<w:top w:w="120" w:type="dxa"/>'
                    f'<w:bottom w:w="120" w:type="dxa"/>'
                    f'<w:left w:w="160" w:type="dxa"/>'
                    f'<w:right w:w="160" w:type="dxa"/>'
                    f'</w:tblCellMar>'
                )
                tblPr[0].append(tblCellMar)

            if not tblPr[0].xpath("w:tblBorders"):
                borders = parse_xml(
                    f'<w:tblBorders {nsdecls("w")}>'
                    f'<w:top w:val="single" w:sz="4" w:space="0" w:color="cbd5e1"/>'
                    f'<w:left w:val="single" w:sz="4" w:space="0" w:color="cbd5e1"/>'
                    f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="cbd5e1"/>'
                    f'<w:right w:val="single" w:sz="4" w:space="0" w:color="cbd5e1"/>'
                    f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="e2e8f0"/>'
                    f'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="e2e8f0"/>'
                    f'</w:tblBorders>'
                )
                tblPr[0].append(borders)

        # Detect columns that are numeric throughout all body rows
        n_cols = len(table.columns) if table.columns else 0
        numeric_cols = set()
        for c_idx in range(n_cols):
            num_count = 0
            body_count = 0
            for r_idx in range(1, len(table.rows)):
                try:
                    c_text = table.cell(r_idx, c_idx).text.strip()
                    if c_text:
                        body_count += 1
                        if re.match(r"^[\$€£¥]?\s*[-+]?\d[\d,]*\.?\d*\s*[%xX]?$", c_text):
                            num_count += 1
                except Exception:
                    pass
            if body_count > 0 and num_count == body_count:
                numeric_cols.add(c_idx)

        # Style rows and cells
        for r_idx, row in enumerate(table.rows):
            is_header = (r_idx == 0)
            for c_idx, cell in enumerate(row.cells):
                cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

                # Apply alignment hints to cell paragraphs if matched
                if alignment_hints:
                    for cp in cell.paragraphs:
                        _apply_alignment_hint(cp, alignment_hints)

                # Header row: shade background and bold text
                if is_header:
                    tcPr = cell._element.get_or_add_tcPr()
                    if not tcPr.xpath("w:shd"):
                        shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="f1f5f9"/>')
                        tcPr.append(shd)
                    for cp in cell.paragraphs:
                        for run in cp.runs:
                            run.bold = True
                        if c_idx in numeric_cols:
                            cp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
                else:
                    # Body cell: if content looks like number/percentage/currency or column is numeric, right align
                    c_text = cell.text.strip()
                    if c_idx in numeric_cols or re.match(r"^[\$€£¥]?\s*[-+]?\d[\d,]*\.?\d*\s*[%xX]?$", c_text):
                        for cp in cell.paragraphs:
                            cp.alignment = WD_ALIGN_PARAGRAPH.RIGHT

    return fixed_count


def postprocess_docx(
    docx_path: str,
    options: ConversionOptions,
    source_metadata: Optional[DocumentMetadata] = None,
    extracted_assets: Optional[ExtractedPdfAssets] = None,
    alignment_hints: Optional[Dict[str, str]] = None
) -> PostprocessingReport:
    """
    Executes the complete post-processing and cleanup pass on the converted DOCX.
    """
    report = PostprocessingReport()

    try:
        doc = docx.Document(docx_path)

        # 0. Normalize non-standard LibreOffice OpenXML alignment attributes ('end' -> 'right', 'start' -> 'left')
        for p in doc.paragraphs:
            pPr = p._element.find(qn("w:pPr"))
            if pPr is not None:
                jc = pPr.find(qn("w:jc"))
                if jc is not None:
                    val = jc.get(qn("w:val"))
                    if val == "end":
                        jc.set(qn("w:val"), "right")
                    elif val == "start":
                        jc.set(qn("w:val"), "left")

        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    for p in cell.paragraphs:
                        pPr = p._element.find(qn("w:pPr"))
                        if pPr is not None:
                            jc = pPr.find(qn("w:jc"))
                            if jc is not None:
                                val = jc.get(qn("w:val"))
                                if val == "end":
                                    jc.set(qn("w:val"), "right")
                                elif val == "start":
                                    jc.set(qn("w:val"), "left")

        # 1. Remove empty paragraphs
        if options.cleanup_blank_paragraphs:
            report.removed_empty_paragraphs = _clean_empty_paragraphs(doc)

        # 2. Normalize heading styles
        if options.normalize_headings:
            report.normalized_headings = _normalize_headings(doc)

        # 3. Re-link dropped images
        if options.relink_images and extracted_assets:
            report.relinked_images = _relink_missing_images(doc, extracted_assets)
            if report.relinked_images > 0:
                report.approximations.append(f"{report.relinked_images} image(s) re-embedded via cleanup pass")

        # 4. Reconstruct plain text tables
        if options.rebuild_text_tables:
            report.reconstructed_tables = _reconstruct_text_tables(doc)
            if report.reconstructed_tables > 0:
                report.approximations.append(f"{report.reconstructed_tables} plain text grid(s) converted into native DOCX tables")

        # 5. Normalize layout alignments (tables, images, headings, cell margins, paragraph alignment hints)
        alignments_fixed = _normalize_alignments(doc, alignment_hints)
        if alignments_fixed > 0:
            report.approximations.append(f"Normalized layout alignments on {alignments_fixed} element(s) (tables, images, cells)")

        # 6. Inject source metadata
        if source_metadata:
            report.injected_metadata_fields = _inject_metadata(doc, source_metadata)

        # 7. Verify RTL and complex scripts
        _verify_and_flag_complex_scripts(doc, report)

        # Save cleaned document
        doc.save(docx_path)

    except Exception as e:
        report.warnings.append(f"Post-processing warning: {str(e)}")

    return report
