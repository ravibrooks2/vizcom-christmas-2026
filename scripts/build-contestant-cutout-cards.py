"""Build 60 four-up, double-sided A4 contestant cards.

Run with Python + reportlab + pypdf. Print at 100%, portrait, duplex long edge.
The live presentation and its roster are not changed by this script.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from xml.sax.saxutils import escape

from pypdf import PdfReader, PdfWriter
from pypdf.generic import DictionaryObject, NameObject
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfdoc import ViewerPreferencesPDFDictionary
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/pdf"
QA = ROOT / "tmp/pdfs/contestant-cutout-cards"
PACK = OUT / "contestant-cards-a4-duplex.pdf"
SAMPLE = OUT / "contestant-cards-test-sheet.pdf"
EXCLUDED = {"11", "40", "59", "64", "65"}
EXPECTED_NAMES = {
    "11": "John Philp", "40": "Dave Jones", "59": "Nathan Miller",
    "64": "Andy Jefferies", "65": "Bruce Gillon",
}
GREEN = colors.HexColor("#174532")
GOLD = colors.HexColor("#9C7830")
INK = colors.HexColor("#202923")
LINE = colors.HexColor("#C7C9C4")
PALE = colors.HexColor("#F3F6F1")
PAGE_W, PAGE_H = A4
MARGIN = 10 * mm
CARD_W = (PAGE_W - 2 * MARGIN) / 2
CARD_H = (PAGE_H - 2 * MARGIN) / 2
PAD = 6 * mm

# Condensed from src/data/gameShowCopy.js and the earlier "Improve Fast 7 Copy"
# chat. The original-winner restriction is explicit; the Grand Prize itself
# remains unrevealed, as in the existing approved printed table-card wording.
INTRO = "If your number is drawn in the Fast 7, you have 30 seconds to choose:"
CHOICES = [
    ("TAKE IT", "Keep your guaranteed prize."),
    ("RISK IT", "Give up your prize for Grand Prize entry."),
]
RULES = [
    ("ONE FAST 7 CHANCE", "One opportunity per person, including redraws."),
    ("NO DECISION IN 30 SECONDS?", "You forfeit your prize and Grand Prize opportunity. Your prize is immediately redrawn."),
    ("FINAL ANSWER", "Your choice is locked in. You cannot win both a Fast 7 prize and the Grand Prize."),
    ("REDRAW WINNERS KEEP IT", "You must keep your prize and cannot enter the Grand Prize draw."),
    ("JOHN'S PRIZES ARE EXTRA", "Everyone remains eligible for Under the Christmas Tree prizes. These do not grant Grand Prize entry."),
]
FINALE = "Only original Fast 7 winners who choose RISK IT within 30 seconds enter the Grand Prize draw at the end of the night."
PRESENCE = "You must be present to win."
START = "Formal entertainment starts at 7:45 PM"


def fonts():
    for name, filename in [("Body", "calibri.ttf"), ("Bold", "calibrib.ttf"), ("Display", "georgiab.ttf")]:
        pdfmetrics.registerFont(TTFont(name, str(Path("C:/Windows/Fonts") / filename)))
    pdfmetrics.registerFontFamily("Body", normal="Body", bold="Bold", italic="Body", boldItalic="Bold")


def para(c, text, x, top, width, *, size=9.7, leading=11.1, font="Body", colour=INK, align=TA_LEFT):
    style = ParagraphStyle("card", fontName=font, fontSize=size, leading=leading,
                           textColor=colour, alignment=align, splitLongWords=False)
    p = Paragraph(text, style)
    _, height = p.wrap(width, 2000)
    p.drawOn(c, x, top - height)
    return top - height


def base(c, x, y):
    c.saveState()
    c.translate(x, y)
    c.setStrokeColor(GREEN)
    c.setLineWidth(.65)
    c.roundRect(2 * mm, 2 * mm, CARD_W - 4 * mm, CARD_H - 4 * mm, 3 * mm, stroke=1, fill=0)
    c.setStrokeColor(GOLD)
    c.setLineWidth(1.2)
    c.line(PAD, CARD_H - 10.7 * mm, CARD_W - PAD, CARD_H - 10.7 * mm)
    para(c, "VIZCOM CHRISTMAS PARTY 2026", PAD, CARD_H - 6 * mm, CARD_W - 2 * PAD,
         font="Bold", size=7.5, leading=8.5, colour=GREEN, align=TA_CENTER)


def front(c, x, y, *, show_footer=False):
    base(c, x, y)
    width = CARD_W - 2 * PAD
    top = para(c, "THE FAST 7", PAD, CARD_H - 13 * mm, width,
               font="Display", size=21, leading=24, colour=GREEN, align=TA_CENTER)
    top = para(c, "RISK IT OR TAKE IT", PAD, top - 2, width,
               font="Bold", size=9.2, leading=11, colour=GOLD, align=TA_CENTER)
    top = para(c, escape(INTRO), PAD, top - 7, width)
    top -= 6
    # Inline choices preserve room for every rule at a readable body size.
    for title, body in CHOICES:
        top = para(c, f'<font color="#174532"><b>{title}</b></font> &nbsp; {escape(body)}', PAD, top, width)
        top -= 3
    top -= 3
    c.setStrokeColor(LINE)
    c.setLineWidth(.45)
    c.line(PAD, top, CARD_W - PAD, top)
    top -= 7
    for title, body in RULES:
        heading = title if title.endswith("?") else title + "."
        top = para(c, f"<b>{escape(heading)}</b> {escape(body)}", PAD, top, width)
        top -= 3
    top -= 1
    c.setStrokeColor(GOLD)
    c.line(PAD, top, CARD_W - PAD, top)
    top -= 7
    top = para(c, "<b>GRAND PRIZE ELIGIBILITY</b><br/>" + escape(FINALE), PAD, top, width)
    top = para(c, escape(PRESENCE), PAD, top - 5, width, font="Bold", colour=GREEN)
    content_bottom = top
    footer_top = 9.5 * mm
    minimum_bottom = footer_top + 8 if show_footer else PAD
    if content_bottom < minimum_bottom:
        raise ValueError(f"Front overflow: bottom {content_bottom:.2f}, required {minimum_bottom:.2f}")
    if show_footer:
        para(c, escape(START), PAD, footer_top, width, size=7.5, leading=9, colour=GREEN, align=TA_CENTER)
    c.restoreState()
    return {"content_bottom_pt": round(content_bottom, 3), "footer_top_pt": round(footer_top, 3) if show_footer else None,
            "body_font_pt": 9.7, "body_leading_pt": 11.1, "inner_width_pt": round(width, 3)}


def back(c, x, y, number, name):
    base(c, x, y)
    width = CARD_W - 2 * PAD
    para(c, "YOUR LUCKY DRAW NUMBER", PAD, CARD_H - 25 * mm, width,
         font="Bold", size=9, leading=11, colour=GREEN, align=TA_CENTER)
    c.setFillColor(GREEN)
    c.setFont("Bold", 132)
    c.drawCentredString(CARD_W / 2, CARD_H - 71 * mm, number)
    c.setStrokeColor(GOLD)
    c.setLineWidth(.7)
    c.line(26 * mm, CARD_H - 77 * mm, CARD_W - 26 * mm, CARD_H - 77 * mm)
    name_size = 18
    while pdfmetrics.stringWidth(name, "Bold", name_size) > width:
        name_size -= .25
    para(c, escape(name), PAD, CARD_H - 84 * mm, width, font="Bold",
         size=name_size, leading=name_size * 1.15, align=TA_CENTER)
    c.restoreState()
    return name_size


def position(slot):
    row, col = divmod(slot, 2)
    return MARGIN + col * CARD_W, PAGE_H - MARGIN - (row + 1) * CARD_H


def guides(c):
    # Symmetrical geometry keeps front/back trim lines aligned on long-edge duplex.
    c.setStrokeColor(LINE)
    c.setLineWidth(.3)
    c.setDash(1.5, 2.5)
    for col in range(3):
        px = MARGIN + col * CARD_W
        c.line(px, MARGIN - 3 * mm, px, PAGE_H - MARGIN + 3 * mm)
    for row in range(3):
        py = MARGIN + row * CARD_H
        c.line(MARGIN - 3 * mm, py, PAGE_W - MARGIN + 3 * mm, py)
    c.setDash()


def load_roster():
    source = (ROOT / "src/data/contestants.js").read_text(encoding="utf-8")
    all_people = dict(re.findall(r'^\s*"(\d{2})":\s*"([^"]+)"', source, flags=re.M))
    assert len(all_people) == 65
    for number, name in EXPECTED_NAMES.items():
        assert all_people[number] == name
    roster = sorted((number, name) for number, name in all_people.items() if number not in EXCLUDED)
    assert len(roster) == 60
    assert len(set(name for _, name in roster)) == 60
    return roster


def normalize(text):
    return " ".join(text.split())


def validate(roster, layout, manifest, name_sizes):
    pdf = PdfReader(PACK)
    assert len(pdf.pages) == 30
    all_back_text = " ".join(normalize(pdf.pages[i].extract_text()) for i in range(1, 30, 2))
    for number, name in roster:
        assert all_back_text.count(name) == 1, f"Missing or repeated {number} {name}"
    for excluded_name in EXPECTED_NAMES.values():
        assert excluded_name not in all_back_text
    for i, page in enumerate(pdf.pages):
        assert abs(float(page.mediabox.width) - PAGE_W) < .01
        assert abs(float(page.mediabox.height) - PAGE_H) < .01
        text = normalize(page.extract_text())
        if i % 2 == 0:
            for sentence in [INTRO, FINALE, PRESENCE, *(v for _, v in CHOICES), *(v for _, v in RULES)]:
                assert text.count(normalize(sentence)) == 4, f"Missing rules on page {i + 1}: {sentence}"
        else:
            batch = roster[(i // 2) * 4: (i // 2 + 1) * 4]
            for _, name in batch:
                assert text.count(name) == 1
        for removed in [START, "Your number. Your moment", "How to play and full rules on the reverse",
                        "THE FAST 7 / RISK IT OR TAKE IT", "Actual size", "RULES FRONT", "NUMBER BACK"]:
            assert removed not in text, f"Removed text remains on page {i + 1}: {removed}"
    sample = PdfReader(SAMPLE)
    assert len(sample.pages) == 2
    for i, page in enumerate(sample.pages):
        assert normalize(page.extract_text()) == normalize(pdf.pages[i].extract_text())
    # Independent long-edge duplex mapping: front x maps to sheet_width - x - w.
    for sheet in manifest:
        for slot, number in enumerate(sheet["front_slot_numbers"]):
            back_slot = sheet["back_slot_numbers"].index(number)
            fx, fy = position(slot)
            bx, by = position(back_slot)
            assert abs(bx - (PAGE_W - fx - CARD_W)) < .01
            assert abs(by - fy) < .01
    result = {"cards": 60, "physical_a4_sheets": 15, "pdf_pages": 30,
              "cards_per_sheet": 4, "card_size_mm": [95, 138.5],
              "excluded_numbers": sorted(EXCLUDED), "body_layout": layout,
              "minimum_name_font_pt": min(name_sizes), "roster_and_rules_verified": True,
              "duplex_geometry_verified": True, "sheets": manifest}
    (QA / "validation.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    QA.mkdir(parents=True, exist_ok=True)
    fonts()
    roster = load_roster()
    c = Canvas(str(PACK), pagesize=A4, pageCompression=1)
    c.setTitle("Vizcom Christmas 2026 - 60 Contestant Cards - A4 Duplex")
    c.setAuthor("Vizcom")
    c.setSubject("15 A4 sheets; four 95 x 138.5 mm cards per sheet. Print at 100%, portrait, duplex long edge.")
    # Viewer preferences are hints; the printer dialog settings still need checking.
    c._doc.Catalog.ViewerPreferences = ViewerPreferencesPDFDictionary()
    c._doc.Catalog.ViewerPreferences["PrintScaling"] = "None"
    c._doc.Catalog.ViewerPreferences["Duplex"] = "DuplexFlipLongEdge"
    manifest, name_sizes = [], []
    layout = None
    for index in range(15):
        batch = roster[index * 4: (index + 1) * 4]
        for slot in range(4):
            layout = front(c, *position(slot))
        guides(c)
        c.showPage()
        # Swap columns for a book-style turn on a portrait sheet's long edge.
        reverse = [batch[1], batch[0], batch[3], batch[2]]
        for slot, (number, name) in enumerate(reverse):
            name_sizes.append(back(c, *position(slot), number, name))
        guides(c)
        c.showPage()
        manifest.append({"sheet": index + 1,
                         "front_slot_numbers": [n for n, _ in batch],
                         "back_slot_numbers": [n for n, _ in reverse]})
    c.save()
    writer = PdfWriter()
    writer.append(PACK, pages=(0, 2))
    writer.add_metadata({"/Title": "Test Sheet - Four Double-sided Contestant Cards"})
    writer._root_object[NameObject("/ViewerPreferences")] = DictionaryObject({
        NameObject("/PrintScaling"): NameObject("/None"),
        NameObject("/Duplex"): NameObject("/DuplexFlipLongEdge"),
    })
    with SAMPLE.open("wb") as stream:
        writer.write(stream)
    (QA / "roster.json").write_text(json.dumps(dict(roster), indent=2), encoding="utf-8")
    guide = """VIZCOM CHRISTMAS 2026 - CONTESTANT CUTOUT CARDS

60 cards on 15 double-sided A4 sheets (30 PDF pages).
Four cards per sheet, each 95 x 138.5 mm after trimming.
Rules on the front; contestant number and name on the back.

PRINT SETTINGS
- A4 paper, portrait orientation.
- Actual size / 100%. Disable Fit, Shrink and booklet printing.
- One PDF page per side. The four-card layout is already built in.
- Print on both sides: flip on LONG EDGE.
- Colour or greyscale both work. All text is dark on white.
- If available, 160-200 gsm stock gives a firmer card; use a weight your
  printer supports for duplex printing. Plain paper also works.

FIRST PRINT THE TEST SHEET
Print contestant-cards-test-sheet.pdf once, using the settings above.
Turn the sheet like a book. Both sides should be upright, and the
dashed trim guides should line up. This test uses contestants 01-04.
Printer feed tolerances can cause slight offsets; the card artwork
and text are inset from the cut guides to allow for this.

PRINT THE FULL SET
Print contestant-cards-a4-duplex.pdf once (all 30 pages) after testing.
If keeping the test sheet, print pages 3-30 of the full PDF to avoid
duplicating contestants 01-04.

CUTTING
Cut the outside dashed guides to remove the 10 mm page margins, then
cut the centre vertical and horizontal dashed guides for four cards.
Cut after double-sided printing. All instruction fronts are identical.
No folding or gluing is required.

EXCLUDED, AS MARKED // IN THE USER'S LIST
11 John Philp; 40 Dave Jones; 59 Nathan Miller; 64 Andy Jefferies;
65 Bruce Gillon. The remaining allocated numbers are not renumbered.

RULES SOURCES
Current React project: src/data/gameShowCopy.js (approved table-card
wording and fuller rules); previous chat: Improve Fast 7 Copy.
The original-winner-only Grand Prize eligibility condition is explicit.
The Grand Prize item and value are not revealed on these cards.
The live presentation and its roster have not been changed.
"""
    (OUT / "contestant-cards-printing.txt").write_text(guide, encoding="utf-8")
    return validate(roster, layout, manifest, name_sizes)


if __name__ == "__main__":
    result = build()
    print(json.dumps({key: value for key, value in result.items() if key != "sheets"}, indent=2))
