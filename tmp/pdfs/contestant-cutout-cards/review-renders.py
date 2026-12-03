from pathlib import Path
import json
from PIL import Image, ImageChops, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
page_files = sorted(root.glob('sheet-*.png'))
assert len(page_files) == 30
front = Image.open(root / 'sheet-01.png').convert('RGB')
back = Image.open(root / 'sheet-02.png').convert('RGB')
w, h = front.size
sx, sy = w / 210, h / 297

def crop_card(page, col=0, row=0):
    return page.crop((round((10 + col*95)*sx), round((10 + row*138.5)*sy),
                      round((10 + (col+1)*95)*sx), round((10 + (row+1)*138.5)*sy)))

reference = front.crop((0, 0, w, round(288*sy)))
for i in range(1, 31, 2):
    current = Image.open(root / f'sheet-{i:02}.png').convert('RGB').crop(reference.getbbox())
    assert not ImageChops.difference(reference, current).getbbox(), f'Changed instruction face on page {i}'

card_front, card_back = crop_card(front), crop_card(back, 1)
gap, top, border = 32, 48, 24
preview = Image.new('RGB', (card_front.width*2+gap+2*border, card_front.height+top+border), '#F0F0EC')
draw = ImageDraw.Draw(preview)
font = ImageFont.truetype('C:/Windows/Fonts/calibrib.ttf', 21)
draw.text((border, 12), 'FRONT / HOW TO PLAY', font=font, fill='#174532')
draw.text((border+card_front.width+gap, 12), 'BACK / YOUR NUMBER', font=font, fill='#174532')
preview.paste(card_front, (border, top))
preview.paste(card_back, (border+card_front.width+gap, top))
preview.save(root.parents[2] / 'output/pdf/contestant-card-preview.png')

# Five full-sheet backs per contact sheet, at sufficient size to inspect names.
for group in range(3):
    collage = Image.new('RGB', (front.width*3, front.height*2), '#E9E9E5')
    for j in range(5):
        page_no = 2 * (group * 5 + j + 1)
        im = Image.open(root / f'sheet-{page_no:02}.png').convert('RGB')
        collage.paste(im, ((j % 3)*w, (j // 3)*h))
    collage.thumbnail((2100, 2100))
    collage.save(root / f'backs-contact-{group+1}.png')

report = {'rendered_pages':len(page_files), 'instruction_faces_pixel_identical':True,
          'preview':'output/pdf/contestant-card-preview.png', 'back_contact_sheets':3}
(root / 'render-validation.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report))
