"""Four identical rules cards per A4, with the full roster on every back.

Print the two-page PDF at Actual size, duplex long edge. Fifteen copies
produce 60 cards. Keep the individual-number generation available separately.
"""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path

from pypdf import PdfReader
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfdoc import ViewerPreferencesPDFDictionary
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/pdf"
QA = ROOT / "tmp/pdfs/shared-roster-cards"
PACK = OUT / "contestant-cards-full-roster-a4-duplex.pdf"
spec = importlib.util.spec_from_file_location("individual_cards", ROOT / "scripts/build-contestant-cutout-cards.py")
cards = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cards)


def roster_back(c, x, y, roster):
    cards.base(c, x, y)
    width = cards.CARD_W - 2 * cards.PAD
    top = cards.para(c, "NAME &amp; NUMBER", cards.PAD, cards.CARD_H - 13 * mm,
                     width, font="Display", size=17, leading=20,
                     colour=cards.GREEN, align=TA_CENTER)
    cards.para(c, "Find your name and allocated draw number", cards.PAD, top - 3,
               width, size=8, leading=9.5, align=TA_CENTER)

    gap = 9
    column_width = (width - gap) / 2
    number_width = 16
    name_size = 8.8
    row_pitch = 9.35
    list_top = cards.CARD_H - 30.5 * mm
    header_y = list_top + 6
    minimum_name_clearance = float("inf")
    for col in range(2):
        left = cards.PAD + col * (column_width + gap)
        c.setFillColor(cards.GREEN)
        c.setFont("Bold", 6.5)
        c.drawString(left + 2, header_y, "NO.")
        c.drawString(left + number_width, header_y, "CONTESTANT")
        c.setStrokeColor(cards.GOLD)
        c.setLineWidth(.4)
        c.line(left, list_top + 2.7, left + column_width, list_top + 2.7)
        for row, (number, name) in enumerate(roster[col * 30:(col + 1) * 30]):
            row_top = list_top - row * row_pitch
            baseline = row_top - 7.2
            if row % 2 == 0:
                c.setFillColor(cards.PALE)
                c.rect(left, row_top - row_pitch, column_width, row_pitch, fill=1, stroke=0)
            c.setFillColor(cards.GREEN)
            c.setFont("Bold", name_size)
            c.drawString(left + 2, baseline, number)
            c.setFillColor(cards.INK)
            c.setFont("Body", name_size)
            c.drawString(left + number_width, baseline, name)
            name_width = pdfmetrics.stringWidth(name, "Body", name_size)
            clearance = column_width - number_width - name_width - 2
            assert clearance >= 0, f"Name overflows: {name}"
            minimum_name_clearance = min(minimum_name_clearance, clearance)
    bottom = list_top - 30 * row_pitch
    c.restoreState()
    return {"names_per_card":60, "columns":2, "rows_per_column":30,
            "name_font_pt":name_size, "row_pitch_pt":row_pitch,
            "list_bottom_pt":round(bottom, 3),
            "minimum_name_clearance_pt":round(minimum_name_clearance, 3)}


def guides(c):
    c.setStrokeColor(cards.LINE)
    c.setLineWidth(.3)
    c.setDash(1.5, 2.5)
    for col in range(3):
        x = cards.MARGIN + col * cards.CARD_W
        c.line(x, cards.MARGIN - 3 * mm, x, cards.PAGE_H - cards.MARGIN + 3 * mm)
    for row in range(3):
        y = cards.MARGIN + row * cards.CARD_H
        c.line(cards.MARGIN - 3 * mm, y, cards.PAGE_W - cards.MARGIN + 3 * mm, y)
    c.setDash()


def validate(roster):
    pdf = PdfReader(PACK)
    assert len(pdf.pages) == 2
    for p in pdf.pages:
        assert abs(float(p.mediabox.width) - cards.PAGE_W) < .01
        assert abs(float(p.mediabox.height) - cards.PAGE_H) < .01
    front = cards.normalize(pdf.pages[0].extract_text())
    for sentence in [cards.INTRO, cards.FINALE, cards.PRESENCE,
                     *(v for _, v in cards.CHOICES), *(v for _, v in cards.RULES)]:
        assert front.count(cards.normalize(sentence)) == 4
    all_text = " ".join(cards.normalize(page.extract_text()) for page in pdf.pages)
    for footer in [cards.START, "60 contestants", "How to play on the reverse", "Actual size", "FRONT - HOW TO PLAY", "BACK - FULL CONTESTANT LIST"]:
        assert footer not in all_text, f"Footer still present: {footer}"
    # Check every individual back crop, rather than total-page text alone.
    import pdfplumber
    with pdfplumber.open(PACK) as rendered:
        back = rendered.pages[1]
        for slot in range(4):
            x, y = cards.position(slot)
            region = back.crop((x, cards.PAGE_H - y - cards.CARD_H,
                                x + cards.CARD_W, cards.PAGE_H - y))
            text = cards.normalize(region.extract_text(x_tolerance=1))
            for number, name in roster:
                assert text.count(f"{number} {name}") == 1, f"Missing pair in back {slot}: {number} {name}"
            for excluded_name in cards.EXPECTED_NAMES.values():
                assert excluded_name not in text
            for char in region.chars:
                assert char["x0"] >= x + cards.PAD - .01
                assert char["x1"] <= x + cards.CARD_W - cards.PAD + .01
    return {"pdf_pages":2, "cards_per_a4_sheet":4, "names_per_back":60,
            "identical_backs":4, "excluded_numbers":sorted(cards.EXCLUDED),
            "print_copies_for_60_cards":15, "rules_and_all_roster_pairs_verified":True}


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    QA.mkdir(parents=True, exist_ok=True)
    cards.fonts()
    roster = cards.load_roster()
    c = Canvas(str(PACK), pagesize=cards.A4, pageCompression=1)
    c.setTitle("Vizcom Christmas 2026 - Rules and Full Contestant Roster - Four-up A4")
    c.setAuthor("Vizcom")
    c.setSubject("Rules front, all 60 allocated names and numbers on every back. Print 15 duplex copies for 60 cards.")
    c._doc.Catalog.ViewerPreferences = ViewerPreferencesPDFDictionary()
    c._doc.Catalog.ViewerPreferences["PrintScaling"] = "None"
    c._doc.Catalog.ViewerPreferences["Duplex"] = "DuplexFlipLongEdge"
    for slot in range(4):
        cards.front(c, *cards.position(slot), show_footer=False)
    guides(c)
    c.showPage()
    for slot in range(4):
        layout = roster_back(c, *cards.position(slot), roster)
    guides(c)
    c.showPage()
    c.save()
    result = validate(roster) | {"layout":layout}
    (QA / "validation.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    (QA / "roster.json").write_text(json.dumps(dict(roster), indent=2), encoding="utf-8")
    return result


if __name__ == "__main__":
    print(json.dumps(build(), indent=2))
