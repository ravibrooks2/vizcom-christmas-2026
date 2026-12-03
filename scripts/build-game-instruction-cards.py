"""Build the shared-copy A5 table card and an exact 30-copy A4 print pack.

Run from the project with: python scripts/build-game-instruction-cards.py
Print the A4 pack at Actual size / 100%, then cut on the centre guide.
The PDFs use the approved wording exported by src/data/gameShowCopy.js.
"""

from __future__ import annotations

import io
import json
from pathlib import Path
import subprocess
from xml.sax.saxutils import escape

from pypdf import PdfReader, PdfWriter, PageObject
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4, A5, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "pdf"
QA = ROOT / "tmp" / "pdfs" / "fast-7-table-cards"
MASTER = OUT / "fast-7-table-card.pdf"
PACK = OUT / "fast-7-table-cards-30.pdf"

GREEN = colors.HexColor("#123E29")
GREEN_DARK = colors.HexColor("#0B2C1D")
GOLD = colors.HexColor("#BC8B2D")
GOLD_PALE = colors.HexColor("#E5D0A0")
PAPER = colors.HexColor("#FFFDF6")
INK = colors.HexColor("#253126")
RED = colors.HexColor("#8E2829")


def load_copy() -> dict:
    module = (ROOT / "src" / "data" / "gameShowCopy.js").as_uri()
    source = (
        f"import {{ tableCardCopy }} from {json.dumps(module)};"
        "process.stdout.write(JSON.stringify(tableCardCopy));"
    )
    completed = subprocess.run(
        ["node", "--input-type=module", "-e", source],
        cwd=ROOT, check=True, capture_output=True, text=True,
    )
    return json.loads(completed.stdout)


def register_fonts() -> None:
    font_root = Path("C:/Windows/Fonts")
    for name, filename in [
        ("CardBody", "calibri.ttf"),
        ("CardBold", "calibrib.ttf"),
        ("CardItalic", "calibrii.ttf"),
        ("CardDisplay", "georgiab.ttf"),
    ]:
        pdfmetrics.registerFont(TTFont(name, str(font_root / filename)))


def paragraph(canvas: Canvas, text: str, x: float, top: float, width: float,
              *, font="CardBody", size=11.0, leading=13.2, colour=INK,
              align=TA_LEFT, min_height=0) -> float:
    style = ParagraphStyle(
        name="card-copy", fontName=font, fontSize=size, leading=leading,
        textColor=colour, alignment=align, spaceBefore=0, spaceAfter=0,
        allowWidows=0, allowOrphans=0,
    )
    item = Paragraph(escape(text), style)
    _, height = item.wrap(width, 2000)
    item.drawOn(canvas, x, top - height)
    return top - max(height, min_height)


def ribbon(canvas: Canvas, x: float, y: float, width: float) -> float:
    """Place the original blank ribbon through a PDF clipping path, unchanged."""
    image = ImageReader(str(ROOT / "public/illustrations/opening-rules/emerald-ribbon.png"))
    native_w, native_h = image.getSize()
    left, top, crop_w, crop_h = 22, 188, 2125, 366
    scale = width / crop_w
    height = crop_h * scale
    canvas.saveState()
    clip = canvas.beginPath()
    clip.rect(x, y, width, height)
    canvas.clipPath(clip, stroke=0, fill=0)
    canvas.drawImage(
        image, x - left * scale,
        y - (native_h - top - crop_h) * scale,
        width=native_w * scale, height=native_h * scale, mask="auto",
    )
    canvas.restoreState()
    return height


def section_heading(canvas: Canvas, text: str, x: float, top: float, width: float) -> float:
    bottom = paragraph(canvas, text, x, top, width,
                       font="CardBold", size=11.4, leading=13.5, colour=GREEN)
    return bottom - 5


def choice_box(canvas: Canvas, title: str, body: str, x: float, top: float,
               width: float, height: float, accent) -> None:
    canvas.setFillColor(colors.white)
    canvas.setStrokeColor(GOLD_PALE)
    canvas.setLineWidth(.65)
    canvas.roundRect(x, top - height, width, height, 7, stroke=1, fill=1)
    canvas.setFillColor(accent)
    canvas.roundRect(x, top - height, 3.2, height, 1.6, stroke=0, fill=1)
    title_bottom = paragraph(canvas, title, x + 11, top - 10, width - 22,
                             font="CardBold", size=12.5, leading=14, colour=accent)
    bottom = paragraph(canvas, body, x + 11, title_bottom - 5, width - 22,
                       size=10.7, leading=12.8)
    if bottom < top - height + 8:
        raise ValueError(f"Choice box is too short for {title}")


def draw_card(canvas: Canvas, copy: dict) -> dict:
    width, height = A5
    left, right = 29.0, width - 29.0
    content_width = right - left
    canvas.setFillColor(PAPER)
    canvas.rect(0, 0, width, height, stroke=0, fill=1)
    canvas.setStrokeColor(GOLD)
    canvas.setLineWidth(.75)
    canvas.roundRect(14, 14, width - 28, height - 28, 11, stroke=1, fill=0)

    # Compact branding leaves the instruction copy comfortably above 10.5 pt.
    paragraph(canvas, copy["brand"], left, height - 28, content_width,
              font="CardBold", size=8.5, leading=10, colour=GREEN, align=TA_CENTER)
    banner_width = width - 44
    banner_y = height - 108
    banner_height = ribbon(canvas, 22, banner_y, banner_width)
    paragraph(canvas, copy["title"], 48, banner_y + banner_height * .76,
              width - 96, font="CardDisplay", size=25, leading=28,
              colour=colors.HexColor("#FFF8DC"), align=TA_CENTER)
    top = paragraph(canvas, copy["subtitle"], left, banner_y - 7, content_width,
                    font="CardDisplay", size=17.5, leading=21,
                    colour=GREEN_DARK, align=TA_CENTER)
    top = paragraph(canvas, copy["tagline"], left, top - 7, content_width,
                    font="CardBold", size=10.5, leading=13,
                    colour=INK, align=TA_CENTER)
    canvas.setStrokeColor(GOLD_PALE)
    canvas.setLineWidth(.6)
    canvas.line(left, top - 11, right, top - 11)
    top -= 22

    top = section_heading(canvas, copy["howToPlayTitle"], left, top, content_width)
    top = paragraph(canvas, copy["howToPlay"], left, top, content_width,
                    size=11, leading=13.2)
    top -= 12

    choice_gap, choice_height = 12, 77
    choice_width = (content_width - choice_gap) / 2
    choice_box(canvas, copy["takeItTitle"], copy["takeIt"], left, top,
               choice_width, choice_height, GREEN)
    choice_box(canvas, copy["riskItTitle"], copy["riskIt"],
               left + choice_width + choice_gap, top,
               choice_width, choice_height, RED)
    top -= choice_height + 13

    top = section_heading(canvas, copy["rulesTitle"], left, top, content_width)
    rules_top = top
    for rule in copy["rules"]:
        canvas.setFillColor(GOLD)
        canvas.circle(left + 2, top - 5.5, 1.6, stroke=0, fill=1)
        top = paragraph(canvas, rule, left + 12, top, content_width - 12,
                        size=10.8, leading=12.9) - 5
    rules_bottom = top

    top -= 2
    canvas.setStrokeColor(GOLD_PALE)
    canvas.line(left, top, right, top)
    top -= 10
    top = section_heading(canvas, copy["finaleTitle"], left, top, content_width)
    top = paragraph(canvas, copy["finale"], left, top, content_width,
                    font="CardBold", size=11, leading=13.2, align=TA_CENTER)
    top = paragraph(canvas, copy["closing"], left, top - 5, content_width,
                    font="CardDisplay", size=12.5, leading=15,
                    colour=GREEN, align=TA_CENTER)

    footer_top = 29
    if top < footer_top + 12:
        raise ValueError(f"Card content collides with the footer: bottom={top:.2f}")
    return {"content_bottom": top, "footer_top": footer_top,
            "rules_top": rules_top, "rules_bottom": rules_bottom,
            "body_font_pt": 10.8, "choice_font_pt": 10.7,
            "native_page_points": [width, height]}


def build(copy: dict) -> dict:
    OUT.mkdir(parents=True, exist_ok=True)
    QA.mkdir(parents=True, exist_ok=True)
    register_fonts()
    canvas = Canvas(str(MASTER), pagesize=A5, pageCompression=1)
    canvas.setTitle("The Fast 7 - Risk It or Take It - Table Instruction Card")
    canvas.setAuthor("Vizcom")
    layout = draw_card(canvas, copy)
    canvas.showPage()
    canvas.save()

    master_page = PdfReader(MASTER).pages[0]
    sheet_w, sheet_h = landscape(A4)
    master_w = float(master_page.mediabox.width)
    half = sheet_w / 2
    left_x = (half - master_w) / 2
    right_x = half + left_x
    # Only a light centre cut guide is added to the imposed sheets.
    guide_stream = io.BytesIO()
    guide_canvas = Canvas(guide_stream, pagesize=(sheet_w, sheet_h))
    guide_canvas.setStrokeColor(colors.HexColor("#AFAFAF"))
    guide_canvas.setLineWidth(.35)
    guide_canvas.setDash(2, 4)
    guide_canvas.line(half, 0, half, sheet_h)
    guide_canvas.showPage()
    guide_canvas.save()
    guide_stream.seek(0)
    guide_page = PdfReader(guide_stream).pages[0]
    writer = PdfWriter()
    for _ in range(15):
        sheet = PageObject.create_blank_page(width=sheet_w, height=sheet_h)
        sheet.merge_translated_page(master_page, left_x, 0)
        sheet.merge_translated_page(master_page, right_x, 0)
        sheet.merge_page(guide_page)
        writer.add_page(sheet)
    writer.add_metadata({
        "/Title": "The Fast 7 - 30 Table Instruction Cards - A4 Two-up",
        "/Author": "Vizcom",
        "/Subject": "Print at Actual size / 100%; 15 A4 sheets, two cards per sheet.",
    })
    with PACK.open("wb") as output:
        writer.write(output)

    # Re-open and validate content/copy counts independently of the authoring API.
    master = PdfReader(MASTER)
    pack = PdfReader(PACK)
    assert len(master.pages) == 1
    assert len(pack.pages) == 15
    flattened = []
    for value in copy.values():
        flattened.extend(value if isinstance(value, list) else [value])
    normalize = lambda value: " ".join(value.split())
    master_text = normalize(master.pages[0].extract_text())
    for text in flattened:
        assert normalize(text) in master_text, f"Missing shared wording: {text}"
    for index, page in enumerate(pack.pages, 1):
        text = normalize(page.extract_text())
        assert text.count(copy["title"]) == 2, f"Bad card count on sheet {index}"
        for sentence in copy["rules"]:
            assert text.count(normalize(sentence)) == 2, f"Missing rule on sheet {index}"
    result = {"master": str(MASTER), "print_pack": str(PACK), "cards": 30,
              "sheets": len(pack.pages), "cards_per_sheet": 2,
              "print_scale": "Actual size / 100%", "layout": layout}
    (QA / "shared-copy.json").write_text(json.dumps(copy, indent=2), encoding="utf-8")
    (QA / "validation.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result


if __name__ == "__main__":
    print(json.dumps(build(load_copy()), indent=2))
