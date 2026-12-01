"""
Native RTF conversion engine.

RTF carries paragraph alignment (`\\qc`, `\\qr`, `\\qj`) that both fallback
engines drop: LibreOffice is not always installed, and Pandoc's RTF reader
converts the file to plain paragraphs. This parser reads the control words
directly so the DOCX keeps the author's alignment, indentation and character
formatting.
"""
import re
import time
from dataclasses import dataclass, field
from typing import List, Optional

from .base import BaseConverter, ExecutionReport
from ..models import ConversionOptions, FileFormat


# Destinations whose contents are not document text.
IGNORABLE_DESTINATIONS = {
    "fonttbl", "colortbl", "stylesheet", "info", "pict", "header", "footer",
    "headerl", "headerr", "headerf", "footerl", "footerr", "footerf",
    "footnote", "ftnsep", "ftnsepc", "ftncn", "aftnsep", "aftnsepc", "aftncn",
    "listtable", "listoverridetable", "rsidtbl", "generator", "themedata",
    "colorschememapping", "datastore", "latentstyles", "xmlnstbl", "mmathPr",
    "upr", "objdata", "result", "nonshppict", "shppict", "shp", "bkmkstart",
    "bkmkend", "panose", "falt", "filetbl", "revtbl", "protusertbl",
    "template", "xmlopen", "do", "comment", "atnid", "atnauthor",
    "annotation", "atnref", "atndate", "atnicn", "company", "operator",
    "category", "keywords", "subject", "title", "author", "doccomm", "manager",
}

ALIGNMENT_MAP = {
    "ql": "left",
    "qc": "center",
    "qr": "right",
    "qj": "justify",
}

SYMBOL_MAP = {
    "lquote": "\u2018",
    "rquote": "\u2019",
    "ldblquote": "\u201c",
    "rdblquote": "\u201d",
    "emdash": "\u2014",
    "endash": "\u2013",
    "bullet": "\u2022",
    "enspace": "\u2002",
    "emspace": "\u2003",
    "qmspace": "\u2005",
}


def _decode_byte(value: int) -> str:
    try:
        return bytes([value]).decode("cp1252")
    except (UnicodeDecodeError, ValueError):
        return chr(value)


@dataclass
class RtfRun:
    text: str
    bold: bool = False
    italic: bool = False
    underline: bool = False
    font_size_pt: Optional[float] = None


@dataclass
class RtfParagraph:
    runs: List[RtfRun] = field(default_factory=list)
    alignment: Optional[str] = None
    left_indent_pt: float = 0.0
    right_indent_pt: float = 0.0
    first_line_indent_pt: float = 0.0
    space_before_pt: float = 0.0
    space_after_pt: float = 0.0


def _initial_state() -> dict:
    return {
        "bold": False,
        "italic": False,
        "underline": False,
        "font_size": None,
        "alignment": "left",
        "left_indent": 0.0,
        "right_indent": 0.0,
        "first_indent": 0.0,
        "space_before": 0.0,
        "space_after": 0.0,
        "unicode_count": 1,
        "unicode_skip": 0,
    }


def _apply_control(word: str, param: Optional[int], state: dict, buffer: List[str]) -> dict:
    """Applies one RTF control word and returns the updated formatting state."""
    if word == "pard":
        state["alignment"] = "left"
        state["left_indent"] = 0.0
        state["right_indent"] = 0.0
        state["first_indent"] = 0.0
        state["space_before"] = 0.0
        state["space_after"] = 0.0
    elif word == "plain":
        state["bold"] = False
        state["italic"] = False
        state["underline"] = False
        state["font_size"] = None
    elif word in ALIGNMENT_MAP:
        state["alignment"] = ALIGNMENT_MAP[word]
    elif word == "b":
        state["bold"] = param != 0
    elif word == "i":
        state["italic"] = param != 0
    elif word == "ul":
        state["underline"] = param != 0
    elif word == "ulnone":
        state["underline"] = False
    elif word == "fs":
        state["font_size"] = (param / 2.0) if param else None
    elif word == "uc":
        state["unicode_count"] = param if param is not None else 1
    elif word == "u":
        if param is not None:
            code = param if param >= 0 else param + 65536
            buffer.append(chr(code))
            # The Unicode escape is followed by `uc` ANSI fallback characters
            # that must not be emitted.
            state["unicode_skip"] = state["unicode_count"]
    elif word in SYMBOL_MAP:
        buffer.append(SYMBOL_MAP[word])
    elif word == "tab":
        buffer.append("\t")
    elif word == "line":
        buffer.append("\n")
    elif word in ("li", "ri", "fi", "sb", "sa"):
        points = (param or 0) / 20.0
        key = {"li": "left_indent", "ri": "right_indent", "fi": "first_indent",
               "sb": "space_before", "sa": "space_after"}[word]
        state[key] = points

    return state


def parse_rtf(text: str) -> List[RtfParagraph]:
    """Parses RTF source into paragraphs with alignment and run formatting."""
    paragraphs: List[RtfParagraph] = []
    runs: List[RtfRun] = []
    buffer: List[str] = []
    state = _initial_state()
    stack: List[dict] = []

    depth = 0
    skip_until_depth: Optional[int] = None
    i = 0
    n = len(text)

    def flush_buffer() -> None:
        nonlocal buffer
        if not buffer:
            return
        chunk = "".join(buffer)
        buffer = []
        if chunk:
            runs.append(
                RtfRun(chunk, state["bold"], state["italic"], state["underline"], state["font_size"])
            )

    def end_paragraph() -> None:
        nonlocal runs
        flush_buffer()
        if runs:
            runs[-1].text = runs[-1].text.rstrip()
            if runs[-1].text == "":
                runs.pop()
        paragraphs.append(
            RtfParagraph(
                runs=list(runs),
                alignment=state["alignment"],
                left_indent_pt=state["left_indent"],
                right_indent_pt=state["right_indent"],
                first_line_indent_pt=state["first_indent"],
                space_before_pt=state["space_before"],
                space_after_pt=state["space_after"],
            )
        )
        runs = []

    while i < n:
        ch = text[i]

        if ch == "{":
            stack.append(dict(state))
            depth += 1
            i += 1
            continue

        if ch == "}":
            if skip_until_depth is not None and depth <= skip_until_depth:
                skip_until_depth = None
            if stack:
                state = stack.pop()
            depth = max(0, depth - 1)
            i += 1
            continue

        if ch != "\\":
            # Raw line breaks in the RTF stream are file formatting, not text.
            if ch in "\r\n":
                i += 1
                continue
            if state["unicode_skip"] > 0:
                state["unicode_skip"] -= 1
            elif skip_until_depth is None:
                buffer.append(ch)
            i += 1
            continue

        # Backslash: control symbol or control word.
        if i + 1 >= n:
            break
        nxt = text[i + 1]

        if nxt in "\\{}":
            if skip_until_depth is None and state["unicode_skip"] == 0:
                buffer.append(nxt)
            i += 2
            continue

        if nxt == "'":
            if state["unicode_skip"] > 0:
                state["unicode_skip"] -= 1
                i += 4
                continue
            hex_digits = text[i + 2:i + 4]
            if len(hex_digits) == 2 and re.fullmatch(r"[0-9a-fA-F]{2}", hex_digits):
                if skip_until_depth is None:
                    buffer.append(_decode_byte(int(hex_digits, 16)))
            i += 4
            continue

        if nxt == "*":
            # `{\*\...}` marks an ignorable destination.
            skip_until_depth = depth
            i += 2
            continue

        if nxt in "-_~":
            if skip_until_depth is None and state["unicode_skip"] == 0:
                buffer.append({"-": "", "_": "-", "~": "\u00a0"}[nxt])
            i += 2
            continue

        if nxt in "\r\n":
            end_paragraph()
            i += 2
            continue

        if not nxt.isalpha():
            i += 2
            continue

        match = re.match(r"([a-zA-Z]+)(-?\d+)?[ ]?", text[i + 1:])
        word = match.group(1)
        param = int(match.group(2)) if match.group(2) is not None else None
        i += match.end() + 1  # +1 for the backslash

        if skip_until_depth is not None:
            continue

        # A destination group (font table, colour table, info block, ...) holds
        # metadata, not document text. Skip the whole group.
        if word in IGNORABLE_DESTINATIONS:
            skip_until_depth = depth
            continue

        if word == "par":
            end_paragraph()
            continue

        state = _apply_control(word, param, state, buffer)

    end_paragraph()
    return [p for p in paragraphs if any(r.text.strip() for r in p.runs)]


class RtfConverter(BaseConverter):
    """
    Converts RTF into DOCX with a native parser that preserves alignment.
    """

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

        try:
            with open(input_path, "rb") as handle:
                raw = handle.read()
            text = raw.decode("latin-1", errors="replace")

            paragraphs = parse_rtf(text)
            if not paragraphs:
                return ExecutionReport(
                    success=False,
                    method_name="rtf_native",
                    warnings=warnings,
                    errors=["RTF file contained no readable paragraphs"],
                    execution_time_ms=(time.time() - start_time) * 1000,
                    fallback_recommended=True,
                    fallback_reason="No paragraphs parsed from RTF",
                )

            import docx
            from docx.enum.text import WD_ALIGN_PARAGRAPH
            from docx.shared import Pt

            alignment_map = {
                "left": WD_ALIGN_PARAGRAPH.LEFT,
                "center": WD_ALIGN_PARAGRAPH.CENTER,
                "right": WD_ALIGN_PARAGRAPH.RIGHT,
                "justify": WD_ALIGN_PARAGRAPH.JUSTIFY,
            }

            document = docx.Document()
            for para in paragraphs:
                paragraph = document.add_paragraph()
                if para.alignment:
                    paragraph.alignment = alignment_map.get(para.alignment)
                if para.left_indent_pt:
                    paragraph.paragraph_format.left_indent = Pt(para.left_indent_pt)
                if para.right_indent_pt:
                    paragraph.paragraph_format.right_indent = Pt(para.right_indent_pt)
                if para.first_line_indent_pt:
                    paragraph.paragraph_format.first_line_indent = Pt(para.first_line_indent_pt)
                if para.space_before_pt:
                    paragraph.paragraph_format.space_before = Pt(para.space_before_pt)
                if para.space_after_pt:
                    paragraph.paragraph_format.space_after = Pt(para.space_after_pt)

                for rtf_run in para.runs:
                    run = paragraph.add_run(rtf_run.text)
                    run.bold = rtf_run.bold
                    run.italic = rtf_run.italic
                    run.underline = rtf_run.underline
                    if rtf_run.font_size_pt:
                        run.font.size = Pt(rtf_run.font_size_pt)

            document.save(output_docx_path)

            return ExecutionReport(
                success=True,
                method_name="rtf_native",
                output_docx_path=output_docx_path,
                warnings=warnings,
                errors=errors,
                execution_time_ms=(time.time() - start_time) * 1000,
            )

        except Exception as exc:  # pragma: no cover - defensive
            return ExecutionReport(
                success=False,
                method_name="rtf_native",
                warnings=warnings,
                errors=[f"Native RTF conversion failed: {exc}"],
                execution_time_ms=(time.time() - start_time) * 1000,
                fallback_recommended=True,
                fallback_reason=str(exc),
            )
