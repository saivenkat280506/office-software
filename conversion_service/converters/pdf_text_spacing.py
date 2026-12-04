"""Keep the word spaces pdf2docx loses on PDFs that position words (TeX output).

Such PDFs have no space glyphs. PyMuPDF synthesizes them, but can report each
one as a span of its own, and pdf2docx discards whitespace-only spans. Folding
those spans into the text span before them keeps the word boundary.
"""


def _fold_space_spans(spans: list) -> list:
    folded = []
    for span in spans:
        chars = span.get("chars") or []
        if folded and chars and all(c["c"] == " " for c in chars):
            previous = folded[-1]
            previous["chars"] = previous["chars"] + chars
            a, b = previous["bbox"], span["bbox"]
            previous["bbox"] = (min(a[0], b[0]), a[1], max(a[2], b[2]), a[3])
        else:
            folded.append(span)
    return folded


def restore_pdf2docx_word_spacing() -> None:
    import fitz

    if getattr(fitz.Page, "_office_spacing_restored", False):
        return

    original_get_text = fitz.Page.get_text

    def get_text_keeping_spaces(page, *args, **kwargs):
        output = original_get_text(page, *args, **kwargs)
        if (args[0] if args else kwargs.get("option")) == "rawdict":
            for block in output.get("blocks", []):
                for line in block.get("lines", []):
                    line["spans"] = _fold_space_spans(line["spans"])
        return output

    fitz.Page.get_text = get_text_keeping_spaces
    fitz.Page._office_spacing_restored = True
