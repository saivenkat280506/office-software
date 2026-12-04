"""Create a deterministic two-column PDF with a ruled table and an image.

Run with conversion_service/.venv/bin/python word/test/make-complex-pdf.py.
"""
from pathlib import Path

import fitz


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "samples" / "complex-layout.pdf"
OUT.parent.mkdir(parents=True, exist_ok=True)

doc = fitz.open()
page = doc.new_page(width=595, height=842)
page.insert_text((55, 55), "Field Operations Review", fontsize=22, fontname="hebo")
page.insert_text((55, 82), "Complex layout fixture | 2026", fontsize=10)

left = [
    "LEFT COLUMN START",
    "The western depot completed its scheduled inspection.",
    "Technicians replaced two filters and recorded pressure readings.",
    "The maintenance window closed before the morning dispatch.",
    "West teams checked power, ventilation, and emergency lighting.",
    "Each finding was entered into the shared operations log.",
    "A supervisor confirmed the equipment returned to service.",
    "The crew attached photographs to the inspection record.",
    "No access issues delayed the work during the scheduled visit.",
    "The depot manager signed the checklist before shift change.",
    "Spare parts were restocked for the next inspection cycle.",
    "The safety lead reviewed open actions with the local team.",
    "All readings stayed within the expected operating range.",
]
right = [
    "RIGHT COLUMN START",
    "The eastern depot received the updated safety checklist.",
    "Supervisors reviewed every entry with the night shift.",
    "A follow-up audit is planned for the end of the month.",
    "East teams tested alarms and inspected the loading area.",
    "The checklist now includes the revised lockout steps.",
    "Two observations were assigned to the facilities group.",
    "The night supervisor uploaded the signed review sheet.",
    "Delivery schedules continued without interruption.",
    "The site lead will confirm actions at the weekly meeting.",
    "All staff received a copy of the updated safety notice.",
    "The next review will include the temporary storage area.",
    "Managers recorded no incidents during the reporting period.",
]
for x, lines in ((55, left), (315, right)):
    y = 145
    for i, line in enumerate(lines):
        page.insert_text((x, y), line, fontsize=12 if i == 0 else 10, fontname="hebo" if i == 0 else "helv")
        y += 24 if i == 0 else 17

# A small embedded bitmap tests PDF image extraction independently of vector art.
pix = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 48, 32), False)
pix.clear_with(0x3478B8)
page.insert_image(fitz.Rect(55, 340, 175, 420), pixmap=pix)
page.insert_text((55, 436), "Inspection badge image", fontsize=9)

# Numbered tasks on either side of the table ensure separate list blocks keep
# their own vertical positions in the reconstructed document.
page.insert_text((55, 464), "1. Prepare the maintenance log", fontsize=10)
page.insert_text((55, 482), "2. Notify the area supervisor", fontsize=10)

# Ruled, three-column table with text in all cells.
x = [55, 230, 365, 540]
y = [520, 550, 580, 610]
for yy in y:
    page.draw_line((x[0], yy), (x[-1], yy), color=(0.2, 0.2, 0.2), width=0.8)
for xx in x:
    page.draw_line((xx, y[0]), (xx, y[-1]), color=(0.2, 0.2, 0.2), width=0.8)
cells = [
    ("Depot", "Checks", "Result"),
    ("West", "18", "Complete"),
    ("East", "21", "Follow-up"),
]
for r, row in enumerate(cells):
    for c, value in enumerate(row):
        page.insert_text((x[c] + 8, y[r] + 20), value, fontsize=10, fontname="hebo" if r == 0 else "helv")

page.insert_text((55, 650), "3. Archive the signed report", fontsize=10)
page.insert_text((55, 668), "4. Schedule the next site visit", fontsize=10)

doc.set_metadata({"title": "Complex layout fixture"})
doc.save(OUT)
print(OUT)
