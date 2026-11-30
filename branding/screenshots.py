"""Frame in-game screenshots for the CurseForge page in the style of the pack banners.

    python -I branding/screenshots.py

Reads branding/source/screens/*.jpg and writes branding/public/screens/*.jpg.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

here = Path(__file__).resolve().parent
src = here / 'source' / 'screens'
out = here / 'public' / 'screens'
out.mkdir(parents=True, exist_ok=True)
font_path = Path('C:/Windows/Fonts/bahnschrift.ttf')
if not font_path.exists():
    font_path = Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
body_path = here / 'fonts' / 'BarlowCondensed-Medium.ttf'

NAVY = (5, 13, 17)
ORANGE = '#F2A057'
CREAM = '#FFF4E0'
MUTED = '#C9D3D6'
W, H = 1280, 672
PAD = 14


def font(size, body=False):
    return ImageFont.truetype(str(body_path if body else font_path), size)


def shot(name, size=(W, H), centering=(.5, .5)):
    return ImageOps.fit(Image.open(src / (name + '.jpg')).convert('RGB'), size,
                        method=Image.Resampling.LANCZOS, centering=centering)


def shade_bottom(im, height, strength=225):
    """Dark gradient rising from the bottom edge, so captions stay readable on bright sky and grass."""
    layer = Image.new('RGBA', im.size)
    pen = ImageDraw.Draw(layer)
    top = im.height - height
    for y in range(top, im.height):
        t = (y - top) / height
        pen.line((0, y, im.width, y), fill=NAVY + (round(strength * t ** 1.3),))
    return Image.alpha_composite(im.convert('RGBA'), layer)


def caption(im, title, text, scale=1.0, left=0):
    im = shade_bottom(im, round(250 * scale))
    pen = ImageDraw.Draw(im)
    x = left + round(44 * scale)
    tf, bf = font(round(46 * scale)), font(round(29 * scale), body=True)
    y = im.height - round(44 * scale) - bf.size
    pen.text((x, y), text, font=bf, fill=MUTED)
    y -= tf.size + round(14 * scale)
    pen.text((x, y), title.upper(), font=tf, fill=CREAM, stroke_width=1, stroke_fill=NAVY)
    pen.rectangle((x + 2, y - round(18 * scale), x + round(64 * scale), y - round(13 * scale)), fill=ORANGE)
    return im


def frame(im):
    """Thin dark frame with an orange keyline, matching the banner art."""
    framed = Image.new('RGB', (im.width + 2 * PAD, im.height + 2 * PAD), NAVY)
    framed.paste(im.convert('RGB'), (PAD, PAD))
    pen = ImageDraw.Draw(framed)
    pen.rectangle((PAD - 3, PAD - 3, PAD + im.width + 2, PAD + im.height + 2), outline='#2A3438', width=1)
    pen.line((PAD, PAD - 3, PAD + 120, PAD - 3), fill=ORANGE, width=3)
    return framed


def save(im, name):
    im.convert('RGB').save(out / (name + '.jpg'), quality=88, optimize=True, progressive=True, subsampling=0)


def single(name, title, text, centering=(.5, .5), left=0):
    save(frame(caption(shot(name, centering=centering), title, text, left=left)), name)


def pair(left, right, name, title, text):
    """Two shots side by side under one caption."""
    gap = 10
    w = (W - gap) // 2
    h = round(w * H / W)
    canvas = Image.new('RGB', (W, h), NAVY)
    canvas.paste(shot(left, (w, h)), (0, 0))
    canvas.paste(shot(right, (w, h)), (w + gap, 0))
    save(frame(caption(canvas, title, text, scale=.8)), name)


single('workshop-yard', 'Hand-built workshop', 'Kilns, masonry and drawer storage come before the first machine.', (.5, .62))
single('steam-boilers', 'The steam age', 'Boilers on a steam bus feed the first bronze machines.')
pair('steam-line', 'steam-multiblocks', 'steam-works', 'A steam factory', 'Steam lines grow into multiblocks before LV.')
single('crop-field', 'Crop fields', 'Breed GregCrops on crop sticks and automate the harvest.', (.5, .7))
single('lv-machines', 'First electricity', 'LV machines take over the workshop processes.', (.5, .62))
single('quest-chapters', 'A guided path', 'From the first gravel to the main factory.', (.5, .5), left=258)
pair('quest-start', 'quest-steam', 'quest-maps', 'Every step mapped', 'Each era has its own quest map with token rewards.')
print('\n'.join(sorted(p.name for p in out.iterdir())))
