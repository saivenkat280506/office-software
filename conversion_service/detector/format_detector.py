"""
Format and Structure Detector for document conversion engine.
Uses magic bytes, file signatures, ZIP manifest analysis, PDF text-layer
inspections, and layout heuristics to accurately categorize source files.
"""
import io
import os
import re
import zipfile
from typing import Optional, Tuple, List
import pypdf
import pypdfium2 as pdfium

from ..models import FileFormat, SourceAnalysis, DocumentMetadata


class FormatDetector:
    """
    Detects input format via magic bytes and inspects structural features.
    """

    @classmethod
    def detect_file_signature(cls, header: bytes, filename: str = "") -> Tuple[FileFormat, str]:
        """
        Detect file format from leading magic bytes and filename hints.
        """
        lower_fn = filename.lower()

        # 1. PDF signature: %PDF-
        if header.startswith(b"%PDF-"):
            return FileFormat.PDF_TEXT, "application/pdf"

        # 2. RTF signature: {\rtf
        clean_header = header.lstrip(b"\xef\xbb\xbf \t\r\n")
        if clean_header.startswith(b"{\\rtf"):
            return FileFormat.RTF, "application/rtf"

        # 3. ZIP-based containers: PK\x03\x04 or PK\x05\x06
        if header.startswith(b"PK\x03\x04") or header.startswith(b"PK\x05\x06"):
            return FileFormat.DOCX, "application/zip"  # will be refined via zip inspection

        # 4. HTML detection
        text_sample = ""
        try:
            text_sample = header[:4096].decode("utf-8", errors="ignore").lower().strip()
        except Exception:
            pass

        if (
            "<!doctype html" in text_sample
            or "<html" in text_sample
            or ("<head" in text_sample and "<body" in text_sample)
            or ("<p>" in text_sample and "</p>" in text_sample and ("<div" in text_sample or "<span" in text_sample))
            or lower_fn.endswith((".html", ".htm", ".xhtml"))
        ):
            return FileFormat.HTML, "text/html"

        # 5. LaTeX detection
        if (
            "\\documentclass" in text_sample
            or "\\begin{document}" in text_sample
            or ("\\usepackage" in text_sample and "\\section" in text_sample)
            or "\\begin{equation}" in text_sample
            or lower_fn.endswith((".tex", ".latex"))
        ):
            return FileFormat.LATEX, "application/x-latex"

        # 6. Markdown detection
        md_patterns = [
            r"^#{1,6}\s+\w+",           # # Header
            r"^\s*[-*+]\s+\[[ x]\]\s+",  # Task list
            r"^```\w*$",                 # Code fence
            r"\[.+?\]\(.+?\)",           # Link
            r"^---\s*$",                 # Frontmatter
        ]
        has_md = any(re.search(pat, text_sample, re.MULTILINE) for pat in md_patterns)
        if has_md or lower_fn.endswith((".md", ".markdown", ".mdown")):
            return FileFormat.MARKDOWN, "text/markdown"

        # 7. Plain text fallback
        return FileFormat.TXT, "text/plain"

    @classmethod
    def inspect_zip_container(cls, file_bytes: bytes, filename: str = "") -> FileFormat:
        """
        Inspect zip archive members to distinguish DOCX, DOTX, and ODT.
        """
        try:
            with zipfile.ZipFile(io.BytesIO(file_bytes), "r") as z:
                names = set(z.namelist())
                # Check OpenDocument Text
                if "mimetype" in names:
                    mimetype_val = z.read("mimetype").decode("utf-8", errors="ignore").strip()
                    if "vnd.oasis.opendocument.text" in mimetype_val:
                        return FileFormat.ODT

                # Check Word DOCX / DOTX
                if "word/document.xml" in names:
                    if "[Content_Types].xml" in names:
                        ct = z.read("[Content_Types].xml").decode("utf-8", errors="ignore")
                        if "template.main+xml" in ct or filename.lower().endswith(".dotx"):
                            return FileFormat.DOTX
                    return FileFormat.DOCX
        except Exception:
            pass

        if filename.lower().endswith(".odt"):
            return FileFormat.ODT
        if filename.lower().endswith(".dotx"):
            return FileFormat.DOTX
        return FileFormat.DOCX

    @classmethod
    def analyze_pdf(
        cls,
        file_bytes: bytes,
        password: Optional[str] = None
    ) -> SourceAnalysis:
        """
        Perform deep inspection of a PDF document:
        - Password protection / encryption
        - Extractable text layer vs scanned / image-based
        - Multi-column layout heuristics
        - Embedded images, fonts, math expressions, RTL/complex scripts
        - Source document metadata
        """
        analysis = SourceAnalysis(
            detected_format=FileFormat.PDF_TEXT,
            mime_type="application/pdf"
        )

        try:
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
        except Exception as e:
            analysis.detected_format = FileFormat.UNKNOWN
            return analysis

        # Check encryption
        if reader.is_encrypted:
            analysis.is_encrypted = True
            decrypted = False
            if password:
                try:
                    decrypted = (reader.decrypt(password) != 0)
                except Exception:
                    decrypted = False
            if not decrypted:
                return analysis  # Caller handles password prompt
            else:
                analysis.is_encrypted = False

        # Metadata extraction
        try:
            if reader.metadata:
                m = reader.metadata
                analysis.metadata = DocumentMetadata(
                    title=m.title or (m.get("/Title") if hasattr(m, "get") else None),
                    author=m.author or (m.get("/Author") if hasattr(m, "get") else None),
                    subject=m.subject or (m.get("/Subject") if hasattr(m, "get") else None),
                    creator=m.creator or (m.get("/Creator") if hasattr(m, "get") else None),
                    creation_date=str(m.creation_date) if m.creation_date else None,
                    modification_date=str(m.modification_date) if m.modification_date else None,
                )
        except Exception:
            pass

        num_pages = len(reader.pages)
        analysis.page_count = num_pages

        total_chars = 0
        total_words = 0
        total_images = 0
        detected_fonts = set()
        multi_column_votes = 0

        # Sample up to first 20 pages for fast analysis
        pages_to_sample = min(num_pages, 20)

        for page_idx in range(pages_to_sample):
            page = reader.pages[page_idx]
            
            # Text extraction
            try:
                page_text = page.extract_text() or ""
                chars_count = len(page_text.strip())
                words_count = len(page_text.split())
                total_chars += chars_count
                total_words += words_count
            except Exception:
                page_text = ""

            # Image extraction count
            try:
                images_on_page = getattr(page, "images", [])
                total_images += len(images_on_page)
            except Exception:
                pass

            # Script detection (RTL and complex scripts)
            if re.search(r"[\u0600-\u06FF\u0590-\u05FF\u4E00-\u9FFF\u0900-\u097F]", page_text):
                analysis.has_rtl_or_complex_script = True

            # Math / equation detection
            if re.search(r"(\$[^$]+\$|\\\[|\\\(|\u2211|\u222B|\u221A|\u2264|\u2265|\u00B1)", page_text):
                analysis.has_math = True

        # Multi-column heuristics and alignment hint extraction using pypdfium2 text page layout
        try:
            pdf_doc = pdfium.PdfDocument(file_bytes)
            for page_idx in range(min(len(pdf_doc), 5)):
                p = pdf_doc[page_idx]
                width, height = p.get_size()
                textpage = p.get_textpage()
                n_rects = textpage.count_rects()
                if n_rects > 0:
                    left_counts = 0
                    right_counts = 0
                    mid_x = width / 2.0
                    margin = width * 0.08
                    for r_i in range(min(n_rects, 100)):
                        rect = textpage.get_rect(r_i)
                        r_center = (rect[0] + rect[2]) / 2.0
                        r_w = rect[2] - rect[0]
                        if r_center < mid_x - margin:
                            left_counts += 1
                        elif r_center > mid_x + margin:
                            right_counts += 1

                        # Extract text in this rectangle for alignment hint
                        try:
                            rect_txt = textpage.get_text_bounded(rect[0], rect[1], rect[2], rect[3]).strip()
                            if rect_txt and 4 <= len(rect_txt) <= 80 and "\n" not in rect_txt:
                                snippet = " ".join(rect_txt.lower().split())[:50]
                                if r_w < width * 0.72 and abs(r_center - mid_x) < (width * 0.08):
                                    analysis.alignment_hints[snippet] = "center"
                                elif r_w < width * 0.60 and rect[0] > width * 0.45 and rect[2] > width * 0.80:
                                    analysis.alignment_hints[snippet] = "right"
                        except Exception:
                            pass

                    if left_counts > 10 and right_counts > 10:
                        multi_column_votes += 1
            pdf_doc.close()
        except Exception:
            pass

        if multi_column_votes >= 1:
            analysis.has_multi_column = True

        analysis.character_count = total_chars
        analysis.word_count = total_words
        analysis.extracted_images_count = total_images
        analysis.fonts = sorted(list(detected_fonts))

        # Scanned vs Text classification:
        # If extractable characters per sampled page is < 30 and there are images, classify as scanned.
        avg_chars = total_chars / max(pages_to_sample, 1)
        if avg_chars < 30 and total_images > 0:
            analysis.is_scanned = True
            analysis.detected_format = FileFormat.PDF_SCANNED
        else:
            analysis.is_scanned = False
            analysis.detected_format = FileFormat.PDF_TEXT

        return analysis


def detect_format_and_properties(
    file_bytes: bytes,
    filename: str = "",
    format_hint: Optional[str] = None,
    password: Optional[str] = None
) -> SourceAnalysis:
    """
    Main entry point for format detection and source document analysis.
    """
    header = file_bytes[:8192]
    detected_format, mime_type = FormatDetector.detect_file_signature(header, filename)

    # If ZIP container detected, inspect internal structure
    if detected_format == FileFormat.DOCX and (header.startswith(b"PK\x03\x04") or header.startswith(b"PK\x05\x06")):
        detected_format = FormatDetector.inspect_zip_container(file_bytes, filename)
        mime_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

    # Honor format hint if compatible
    if format_hint:
        hint_clean = format_hint.lower().strip().lstrip(".")
        hint_map = {
            "pdf": FileFormat.PDF_TEXT,
            "markdown": FileFormat.MARKDOWN,
            "md": FileFormat.MARKDOWN,
            "html": FileFormat.HTML,
            "htm": FileFormat.HTML,
            "docx": FileFormat.DOCX,
            "dotx": FileFormat.DOTX,
            "odt": FileFormat.ODT,
            "rtf": FileFormat.RTF,
            "latex": FileFormat.LATEX,
            "tex": FileFormat.LATEX,
            "txt": FileFormat.TXT,
        }
        if hint_clean in hint_map and detected_format in (FileFormat.TXT, FileFormat.UNKNOWN):
            detected_format = hint_map[hint_clean]

    # If it's a PDF, perform deep PDF analysis
    if detected_format in (FileFormat.PDF_TEXT, FileFormat.PDF_SCANNED) or header.startswith(b"%PDF-"):
        pdf_analysis = FormatDetector.analyze_pdf(file_bytes, password=password)
        return pdf_analysis

    # If it's native DOCX/DOTX, extract exact metrics via python-docx
    if detected_format in (FileFormat.DOCX, FileFormat.DOTX):
        try:
            import docx
            doc = docx.Document(io.BytesIO(file_bytes))
            words = sum(len(p.text.split()) for p in doc.paragraphs)
            for t in doc.tables:
                for r in t.rows:
                    for c in r.cells:
                        words += len(c.text.split())
            headings = sum(1 for p in doc.paragraphs if (p.style.name or "").lower().startswith("heading"))
            images = sum(1 for rel in doc.part.rels.values() if "image" in rel.target_ref.lower())
            props = doc.core_properties
            meta = DocumentMetadata(
                title=props.title,
                author=props.author,
                subject=props.subject,
                keywords=[k.strip() for k in props.keywords.split(",")] if props.keywords else None,
            )
            return SourceAnalysis(
                detected_format=detected_format,
                mime_type=mime_type,
                encoding="utf-8",
                is_encrypted=False,
                is_scanned=False,
                page_count=1,
                word_count=words,
                character_count=len(str(words)),
                extracted_images_count=images,
                detected_tables_count=len(doc.tables),
                detected_headings_count=headings,
                metadata=meta
            )
        except Exception:
            pass

    # Basic source analysis for text formats
    text_content = ""
    try:
        text_content = file_bytes.decode("utf-8", errors="ignore")
    except Exception:
        pass

    detected_headings = 0
    detected_tables = 0
    alignment_hints = {}

    if detected_format == FileFormat.HTML:
        try:
            from bs4 import BeautifulSoup
            soup = BeautifulSoup(text_content, "html.parser")
            
            # Extract alignment hints from HTML elements
            for el in soup.find_all(["p", "h1", "h2", "h3", "h4", "h5", "h6", "div", "blockquote", "td", "th"]):
                align = (el.get("align") or "").lower()
                style = (el.get("style") or "").lower()
                if not align and "text-align" in style:
                    m = re.search(r"text-align:\s*(center|right|justify|left)", style)
                    if m:
                        align = m.group(1)
                if align in ("center", "right", "justify"):
                    t = el.get_text().strip().lower()
                    if t:
                        snippet = " ".join(t.split())[:50]
                        alignment_hints[snippet] = align

            for t in soup(["script", "style"]):
                t.decompose()
            visible_text = soup.get_text()
            words = len(visible_text.split())
            chars = len(visible_text)
            detected_headings = len(soup.find_all(re.compile(r"^h[1-6]$", re.IGNORECASE)))
            detected_tables = len(soup.find_all("table"))
        except Exception:
            words = len(text_content.split())
            chars = len(text_content)
    elif detected_format == FileFormat.MARKDOWN:
        words = len(text_content.split())
        chars = len(text_content)
        detected_headings = len(re.findall(r"^#{1,6}\s+\w+", text_content, re.MULTILINE))
        detected_tables = 1 if re.search(r"^\|.+\|$", text_content, re.MULTILINE) else 0
        # Check inline HTML tags with alignment in markdown
        for align_match in re.finditer(r"<(?:p|h\d|div)\s+[^>]*(?:align=[\"'](center|right|justify)[\"']|style=[\"'][^\"']*text-align:\s*(center|right|justify))[^>]*>([\s\S]*?)<\/(?:p|h\d|div)>", text_content, re.IGNORECASE):
            al = (align_match.group(1) or align_match.group(2) or "").lower()
            inner_text = re.sub(r"<[^>]+>", " ", align_match.group(3)).strip().lower()
            if al and inner_text:
                alignment_hints[" ".join(inner_text.split())[:50]] = al
    elif detected_format == FileFormat.RTF:
        words = len(text_content.split())
        chars = len(text_content)
        # Extract \qc (center), \qr (right), \qj (justify) paragraph alignment hints
        rtf_paragraphs = text_content.split(r"\par")
        for r_p in rtf_paragraphs:
            al = None
            if r"\qc" in r_p:
                al = "center"
            elif r"\qr" in r_p:
                al = "right"
            elif r"\qj" in r_p:
                al = "justify"
            if al:
                # Strip RTF tags and control symbols
                clean_t = re.sub(r"\\[a-zA-Z]+(-?\d+)?\s?|[{}]|\\'[0-9a-fA-F]{2}", " ", r_p).strip()
                if clean_t:
                    snippet = " ".join(clean_t.split())[:50].lower()
                    if snippet:
                        alignment_hints[snippet] = al
    elif detected_format == FileFormat.LATEX:
        words = len(text_content.split())
        chars = len(text_content)
        # Extract \begin{center} ... \end{center}
        for m in re.finditer(r"\\begin\{center\}([\s\S]*?)\\end\{center\}", text_content):
            c_text = re.sub(r"\\[a-zA-Z]+|\{|\}", " ", m.group(1)).strip().lower()
            for line in c_text.splitlines():
                snippet = " ".join(line.split())[:50]
                if snippet:
                    alignment_hints[snippet] = "center"
        # Extract \begin{flushright} ... \end{flushright}
        for m in re.finditer(r"\\begin\{flushright\}([\s\S]*?)\\end\{flushright\}", text_content):
            r_text = re.sub(r"\\[a-zA-Z]+|\{|\}", " ", m.group(1)).strip().lower()
            for line in r_text.splitlines():
                snippet = " ".join(line.split())[:50]
                if snippet:
                    alignment_hints[snippet] = "right"
    elif detected_format == FileFormat.TXT:
        words = len(text_content.split())
        chars = len(text_content)
        detected_tables = 1 if re.search(r"^\|.+\|$", text_content, re.MULTILINE) else 0
        lines = text_content.splitlines()
        for line in lines:
            stripped = line.strip()
            if not stripped or len(stripped) > 80:
                continue
            leading_spaces = len(line) - len(line.lstrip())
            # Right-aligned lines (large indentation or right-aligned metadata/totals)
            if leading_spaces >= 20 and (
                stripped.lower().startswith(("date:", "total", "subtotal", "tax", "signature:", "authorized", "signed", "approved", "invoice", "amount", "page", "$"))
                or re.match(r"^[\$€£¥]?\s*[-+]?\d[\d,]*\.?\d*", stripped)
            ):
                alignment_hints[" ".join(stripped.lower().split())[:50]] = "right"
            # Centered lines (moderate indentation or centered titles)
            elif 10 <= leading_spaces < 20 and len(stripped) < 45 and not stripped.startswith("|"):
                alignment_hints[" ".join(stripped.lower().split())[:50]] = "center"
    else:
        words = len(text_content.split())
        chars = len(text_content)

    return SourceAnalysis(
        detected_format=detected_format,
        mime_type=mime_type,
        encoding="utf-8",
        is_encrypted=False,
        is_scanned=False,
        page_count=1,
        word_count=words,
        character_count=chars,
        detected_headings_count=detected_headings,
        detected_tables_count=detected_tables,
        has_math=("\\begin{equation}" in text_content or "$$" in text_content),
        has_rtl_or_complex_script=bool(re.search(r"[\u0600-\u06FF\u0590-\u05FF\u4E00-\u9FFF\u0900-\u097F]", text_content)),
        alignment_hints=alignment_hints
    )
