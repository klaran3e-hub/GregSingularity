"""Subtle animations for items and indicator textures that should look live.

    python -I tools/item-art/item-animations.py

Each sprite becomes a vertical strip of 16x16 frames plus a .png.mcmeta. Frame 0 is always the static
sprite unchanged, and the script reads frame 0 back as its base, so rerunning it is idempotent.
gregtech-atlas.py rewrites item sprites as static PNGs and deletes their .mcmeta files; run
item-variety.py and then this script after it.

Effects:
  pulse   - a glow colour breathes in over the brighter, non-outline pixels (capsules, plasma, isotopes)
  heat    - hot metal brightens toward white-yellow and back (interpolated)
  glint   - a diagonal highlight sweeps across, then rests (optics, solar cells)
  charge  - the coloured indicator bars on the energizer brighten and dim

charge_0..5 and solar_live are block textures used by separate Ad Astra energizer and solar panel models
(the blockstate picks a model per level), not frames swapped by code, so each can animate on its own.
"""
import json, math
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ITEM = ROOT / 'pack/overrides/kubejs/assets/kubejs/textures/item'
EXPEDITION = ROOT / 'addons/gtibd-core/resources/assets/gtibd_core/textures/block/expedition'
TAU = 2 * math.pi

# name: (folder, effect, glow colour)
TARGETS = {
    'uv_naquadria_capsule': (ITEM, 'pulse', (92, 236, 120)),
    'zpm_isotope_capsule': (ITEM, 'pulse', (196, 240, 92)),
    'singularity_pair_capsule': (ITEM, 'pulse', (176, 112, 255)),
    'zpm_europium_target': (ITEM, 'pulse', (255, 136, 196)),
    'luv_plasma_coupon': (ITEM, 'pulse', (226, 132, 255)),
    'luv_fusion_specimen': (ITEM, 'pulse', (255, 170, 120)),
    'zpm_irradiated_cask': (ITEM, 'pulse', (132, 255, 112)),
    'luv_optical_core': (ITEM, 'glint', (170, 236, 255)),
    'zpm_europa_reticle': (ITEM, 'glint', (150, 255, 236)),
    **{name: (ITEM, 'heat', (255, 236, 170)) for name in (
        'hot_aluminium_billet', 'hot_hv_trial_billet', 'hot_kanthal_billet', 'hot_stainless_billet',
        'hot_titanium_billet', 'hot_clean_panel', 'iv_hot_nichrome', 'iv_hot_tungsten', 'iv_hot_tungstensteel',
        'luv_hot_conductor', 'luv_hot_hssg', 'luv_hot_palladium', 'zpm_hot_americium_coupon')},
    **{f'charge_{i}': (EXPEDITION, 'charge', None) for i in range(1, 6)},
    'solar_live': (EXPEDITION, 'glint', (150, 210, 255)),
}


def lum(c):
    return .299 * c[0] + .587 * c[1] + .114 * c[2]


def sat(c):
    return (max(c[:3]) - min(c[:3])) / 255


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def frames(base, effect, glow):
    w = base.width
    src = base.load()
    pix = [(x, y, src[x, y]) for y in range(w) for x in range(w) if src[x, y][3] > 0]
    out = []
    if effect in ('pulse', 'heat', 'charge'):
        count = 8
        for i in range(count):
            s = (1 - math.cos(TAU * i / count)) / 2  # 0 on frame 0, peak half way
            im = base.copy(); px = im.load()
            for x, y, c in pix:
                L = lum(c)
                if effect == 'pulse' and L > 70:
                    px[x, y] = mix(c[:3], glow, s * .45 * min(1, (L - 70) / 120)) + (c[3],)
                elif effect == 'heat':
                    hot = max(0, (c[0] - c[2]) / 255) * min(1, L / 160)
                    if hot > .08:
                        px[x, y] = mix(c[:3], glow, s * .45 * hot) + (c[3],)
                elif effect == 'charge' and sat(c) > .35:
                    px[x, y] = mix(c[:3], (255, 255, 255), s * .35) + (c[3],)
            out.append(im)
        meta = {'frametime': 4 if effect != 'charge' else 3, 'interpolate': True}
    else:  # glint: rest on frame 0, then a short diagonal sweep
        count = 8
        for i in range(count):
            im = base.copy(); px = im.load()
            if i:
                band = -3 + (i - 1) * (2 * w + 6) / (count - 2)
                for x, y, c in pix:
                    d = abs((x + y) - band)
                    if d < 2.5 and lum(c) > 40:
                        # Pale optics need a coloured glint to show; darker cells take a white one.
                        tone = glow if d > 1 or lum(c) > 200 else (255, 255, 255)
                        px[x, y] = mix(c[:3], tone, (.8 if lum(c) > 200 else .55) * (1 - d / 2.5)) + (c[3],)
            out.append(im)
        meta = {'frametime': 2, 'frames': [{'index': 0, 'time': 50}] + list(range(1, count))}
    return out, meta


def main():
    for name, (folder, effect, glow) in TARGETS.items():
        path = folder / f'{name}.png'
        img = Image.open(path).convert('RGBA')
        base = img.crop((0, 0, img.width, img.width))
        seq, meta = frames(base, effect, glow)
        strip = Image.new('RGBA', (base.width, base.width * len(seq)))
        for i, f in enumerate(seq):
            strip.paste(f, (0, i * base.width))
        strip.save(path, optimize=True)
        Path(str(path) + '.mcmeta').write_text(json.dumps({'animation': meta}, separators=(',', ':')) + '\n', encoding='utf8')
        print(name, effect, len(seq))


if __name__ == '__main__':
    main()
