"""Generate a deterministic, synthetic PDF for PDF-to-DOCX regression tests."""
import os
import sys

import pymupdf as fitz


out = sys.argv[1]
doc = fitz.open()
logo_path = out + ".png"
logo = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 20, 20), False)
logo.clear_with(90)
logo.save(logo_path)
page_size = (612, 792)
pages = []
body = (
    "Reliable conversion preserves every word in reading order, including "
    "justified paragraphs and low-cost methods for careful document review. "
    "These compact synthetic pages exercise layout without personal data."
)

for page_index in range(3):
    page = doc.new_page(width=page_size[0], height=page_size[1])
    page.insert_textbox(fitz.Rect(72, 38, 540, 78), f"Fidelity Fixture Page {page_index + 1}",
                        fontsize=20, fontname="hebo", align=fitz.TEXT_ALIGN_CENTER)
    page.insert_textbox(fitz.Rect(72, 95, 540, 185), body, fontsize=11,
                        fontname="helv", align=fitz.TEXT_ALIGN_JUSTIFY, lineheight=1.25)
    # Individually positioned words have no encoded space glyphs.
    x, y = 72, 220
    for word in ("Word", "gaps", "come", "from", "measured", "positions."):
        page.insert_text((x, y), word, fontsize=11, fontname="helv")
        x += fitz.get_text_length(word, fontname="helv", fontsize=11) + 4
    x = 72
    for fragment in ("tech", "niques"):
        page.insert_text((x, 240), fragment, fontsize=11, fontname="helv")
        x += fitz.get_text_length(fragment, fontname="helv", fontsize=11) + 0.1
    x = 72
    for fragment in ("low", "-", "cost"):
        page.insert_text((x, 257), fragment, fontsize=11, fontname="helv")
        x += fitz.get_text_length(fragment, fontname="helv", fontsize=11) + 0.1
    page.insert_text((72, 270), "low-cost hyphenated words stay joined", fontsize=11)
    page.insert_text((72, 315), "Education", fontsize=14, fontname="hebo")
    page.insert_text((88, 340), "•", fontsize=11)
    page.insert_text((104, 340), "A distinct list item", fontsize=11)
    page.insert_text((88, 360), "•", fontsize=11)
    page.insert_text((104, 360), "A second distinct list item", fontsize=11)
    page.insert_text((72, 400), "Experience", fontsize=14, fontname="hebo")
    page.insert_text((72, 430), "Research Associate", fontsize=11)
    page.insert_text((450, 430), "2024–2026", fontsize=11)
    # A small vector logo must remain small in editable mode.
    page.draw_rect(fitz.Rect(72, 470, 96, 494), color=(0.1, 0.35, 0.65), fill=(0.1, 0.35, 0.65))
    page.insert_image(fitz.Rect(108, 468, 132, 492), filename=logo_path)
    page.insert_text((104, 488), "Synthetic logo and table below", fontsize=10)
    table = fitz.Rect(72, 520, 540, 590)
    page.draw_rect(table, color=(0.25, 0.3, 0.4), width=0.7)
    page.draw_line((260, 520), (260, 590), color=(0.25, 0.3, 0.4), width=0.7)
    page.draw_line((420, 520), (420, 590), color=(0.25, 0.3, 0.4), width=0.7)
    page.draw_line((72, 555), (540, 555), color=(0.25, 0.3, 0.4), width=0.7)
    for text, pos in [("Topic", (80, 542)), ("Method", (268, 542)), ("Status", (428, 542)),
                      ("Spacing", (80, 578)), ("Position-aware", (268, 578)), ("Pass", (428, 578))]:
        page.insert_text(pos, text, fontsize=9)
    pages.append(page)

source_text = "\n".join(doc[index].get_text(sort=True) for index in range(len(pages)))
doc.save(out, garbage=4, deflate=True)
os.remove(logo_path)
with open(os.path.splitext(out)[0] + ".txt", "w", encoding="utf-8") as target:
    target.write(source_text)

# A TeX-like single text object with all inter-word gaps encoded by TJ
# positioning adjustments. pdf2docx's rawdict flags=0 path previously joined
# these words because it disabled PyMuPDF's synthetic whitespace.
tj_doc = fitz.open()
tj_page = tj_doc.new_page(width=612, height=792)
tj_page.insert_font(fontname="helv")
tj_page.insert_text((72, 100), "placeholder", fontsize=12, fontname="helv")
tj_xref = tj_page.get_contents()[0]
tj_doc.update_stream(
    tj_xref,
    b"BT /helv 12 Tf 72 100 Td "
    b"[(The) -250 (quick) -250 (brown) -250 (fox) -250 (jumps) "
    b"-250 (over) -250 (hidden) -250 (spaces) -250 (in) -250 "
    b"(a) -250 (resume.)] TJ ET",
)
tj_path = os.path.splitext(out)[0] + "-tj.pdf"
tj_doc.save(tj_path, garbage=4, deflate=True)
with open(os.path.splitext(out)[0] + "-tj.txt", "w", encoding="utf-8") as target:
    target.write(tj_page.get_text("text"))
