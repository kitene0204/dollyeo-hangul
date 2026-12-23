from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root = Path(__file__).resolve().parent.parent
BG, INK, LINE, ACC, CHO, JUNG, JONG, WHITE = '#fff6e4', '#2b2a33', '#4a3f35', '#b81d55', '#cfe4fa', '#ffdcae', '#ccebc6', '#ffffff'
bold = lambda s: ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf', s)

def wheel(d, cx, cy, r, letters=True):
    box = [cx - r, cy - r, cx + r, cy + r]
    for i, c in enumerate([JUNG, JONG, CHO]):
        d.pieslice(box, -90 + 120 * i, 30 + 120 * i, fill=c, outline=LINE, width=max(2, r // 22))
    h = r * 0.46
    d.ellipse([cx - h, cy - h, cx + h, cy + h], fill=WHITE, outline=LINE, width=max(2, r // 22))
    d.text((cx, cy), '가' if letters else 'ㄱ', font=bold(int(h * 1.15)), fill=INK, anchor='mm')
    d.polygon([(cx - r * .2, cy - r * 1.16), (cx + r * .2, cy - r * 1.16), (cx, cy - r * .74)], fill=ACC)

def icon(size, name, letters=False):
    s = 1024
    im = Image.new('RGB', (s, s), BG)
    wheel(ImageDraw.Draw(im), 512, 545, 405, letters)
    im.resize((size, size), Image.LANCZOS).save(root / name)

icon(32, 'favicon-32x32.png'); icon(180, 'apple-touch-icon.png'); icon(512, 'icon-512.png', True)
im = Image.new('RGB', (1200, 630), BG)
d = ImageDraw.Draw(im)
wheel(d, 950, 335, 215)
d.text((80, 160), '돌려돌려', font=bold(120), fill=INK)
d.text((80, 300), '글자판', font=bold(120), fill=ACC)
d.text((84, 475), '돌리고 · 말하고 · 쓰고 · 읽어요', font=bold(40), fill=INK)
im.save(root / 'og-image.png')
