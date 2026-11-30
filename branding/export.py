"""Size original GregSingularity artwork for the game, project pages and Discord."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

root = Path(__file__).resolve().parents[1]
source = Path(__file__).resolve().parent / 'source'
out = root / 'branding' / 'public'
menu = root / 'pack/overrides/config/gtibd-interface'
out.mkdir(parents=True, exist_ok=True)
font_path = Path('C:/Windows/Fonts/bahnschrift.ttf')
if not font_path.exists():
    font_path = Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')

def font(size):
    return ImageFont.truetype(str(font_path), size)

def artwork(key):
    return Image.open(source / (key + '.png')).convert('RGB')

def cover(key, size, center=(.5, .5)):
    return ImageOps.fit(artwork(key), size, method=Image.Resampling.LANCZOS, centering=center)

def banner(key, title, filename):
    im = cover(key, (1400, 380))
    shade = Image.new('RGBA', im.size)
    pen = ImageDraw.Draw(shade)
    for x in range(990):
        pen.line((x,0,x,380), fill=(5,13,17,round(190*(1-x/990))))
    im = Image.alpha_composite(im.convert('RGBA'), shade)
    draw = ImageDraw.Draw(im)
    draw.rectangle((61,109,125,114),fill='#F2A057')
    draw.text((57,136),title,font=font(77),fill='#FFF4E0',stroke_width=1,stroke_fill='#1D2120')
    im.convert('RGB').save(out / filename, quality=91, optimize=True, subsampling=0)

for key, title, name in [
    ('hero','GregSingularity','cover'),('workshop','The first bronze','workshop'),
    ('automation','Factory automation','automation'),('space','Off-world industry','space'),
    ('community','Community & support','community'),('automation','GregSingularity Core','core-cover'),
    ('workshop','Materials & tooling','core-tools'),('space','Spaceflight systems','core-space'),
    ('community','Installation & support','core-install')]:
    banner(key, title, name+'.jpg')
cover('mark',(512,512)).save(out/'gregsingularity.png',optimize=True)
cover('core',(512,512)).save(out/'gregsingularity-core.png',optimize=True)
cover('core',(256,256)).save(root/'addons/gtibd-core/resources/logo.png',optimize=True)
cover('mark',(128,128)).save(root/'pack/overrides/icon.png',optimize=True)

def transition(key, filename, center=(.5, .5)):
    """Loading and transition backdrop. The sources are 1672x941, so they stay at that size rather than
    being upscaled; a soft dark band behind the centred wordmark and status text keeps them readable."""
    im = cover(key, (1672, 941), center).convert('RGBA')
    shade = Image.new('RGBA', im.size)
    px = shade.load()
    for y in range(im.height):
        for x in range(0, im.width):
            dx, dy = (x - im.width / 2) / (im.width * .42), (y - im.height / 2) / (im.height * .30)
            t = max(0., 1 - (dx * dx + dy * dy))
            px[x, y] = (4, 10, 16, round(150 * t * t * (3 - 2 * t)))
    Image.alpha_composite(im, shade).convert('RGB').save(menu / filename, quality=92, optimize=True, subsampling=0)

# Startup keeps control-bay.png; each world transition gets its own scene.
transition('workshop', 'transition-joining.jpg')
transition('automation', 'transition-reading.jpg')
transition('hero', 'transition-level.jpg')
transition('space', 'transition-receiving.jpg')

# Title and pause draw the wordmark at about 238x29 GUI units; 4x that is plenty and keeps the file small.
# The loading screens draw it much larger, so they keep the full-size wordmark.png.
mark = Image.open(menu / 'wordmark.png').convert('RGBA')
small = mark.resize((952, round(mark.height * 952 / mark.width)), Image.Resampling.LANCZOS)
small.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2)).save(menu / 'wordmark-menu.png', optimize=True)
