"""Give the gas fluids real tonal depth and animate spent_fusion_helium.

    python -I tools/item-art/fluid-depth.py

gregtech-atlas.py tints GregTech gas textures that only have four flat tones (and refinery_gas has a
single frame), so these four came out nearly flat. This repaints them with a seamless, looping swirl:
periodic in x, y and time, so the still and flow sheets tile and loop without a seam. Run it after
gregtech-atlas.py. Frame counts and frame times match what the other fluids use.
"""
import json, math
from pathlib import Path
from PIL import Image

BLOCK = Path(__file__).resolve().parents[2] / 'pack/overrides/kubejs/assets/kubejs/textures/block'

# name: (base colour, frames, frametime, levels, kind)
FLUIDS = {
    'end_atmosphere': ((204, 203, 217), 20, 2, 'gas'),
    'vacuum_shield_gas': ((183, 206, 205), 20, 1, 'gas'),
    'zpm_europium_plasma': ((245, 212, 210), 20, 2, 'plasma'),
    'spent_fusion_helium': ((162, 170, 195), 32, 2, 'spent'),
}
TAU = 2 * math.pi
# (kx, ky, time harmonic, amplitude, phase): integer wave numbers keep everything periodic.
WAVES = [(1, 1, 1, 1.0, .3), (2, -1, -1, .7, 1.9), (-1, 2, 2, .55, 4.1), (3, 1, 1, .35, 2.6), (1, -3, -2, .3, 5.2)]


def field(x, y, t, size, frames, flow, seed):
    u, v, p = x / size, y / size, t / frames
    if flow:
        v -= p  # flow sheets drift one full tile down per loop
    # Gentle domain warp makes the bands curl like gas instead of looking like plaid.
    wu = u + .12 * math.sin(TAU * (v + p + seed))
    wv = v + .12 * math.sin(TAU * (wu * 2 - p + seed * 2))
    total = sum(a * math.cos(TAU * (kx * wu + ky * wv + m * p) + ph + seed) for kx, ky, m, a, ph in WAVES)
    return total / sum(w[3] for w in WAVES)


def ramp(base, kind):
    lo, hi = (.80, 1.10) if kind != 'spent' else (.78, 1.06)
    steps = 7
    out = []
    for i in range(steps):
        f = lo + (hi - lo) * i / (steps - 1)
        c = [min(255, round(v * f)) for v in base]
        if i == steps - 1:
            c = [round(v + (255 - v) * .35) for v in c]
        out.append(tuple(c))
    return out


def paint(name, base, frames, frametime, kind):
    seed = sum(map(ord, name)) % 97 / 97
    tones = ramp(base, kind)
    for size, suffix in ((16, 'still'), (32, 'flow')):
        im = Image.new('RGBA', (size, size * frames))
        px = im.load()
        for t in range(frames):
            for y in range(size):
                for x in range(size):
                    # Sample at the 16x16 texel scale so flow texels match still texels in size.
                    sx, sy = (x, y) if size == 16 else (x / 2, y / 2)
                    n = field(sx, sy, t, 16, frames, suffix == 'flow', seed)
                    grain = ((x * 73 + y * 151 + t * 31) % 17) / 17 - .5
                    n = .5 + .5 * n + .08 * grain
                    if kind == 'spent':
                        n -= .18 * max(0, math.sin(TAU * (sy / 16 * 3 + sx / 16 + t / frames)) - .7)
                    level = max(0, min(len(tones) - 1, int(n * len(tones))))
                    c = tones[level]
                    if kind == 'plasma' and n > .9:
                        c = (255, 246, 238)
                    px[x, size * t + y] = c + (255,)
        path = BLOCK / f'{name}_{suffix}.png'
        im.save(path, optimize=True)
        Path(str(path) + '.mcmeta').write_text(
            json.dumps({'animation': {'frametime': frametime}}, separators=(',', ':')) + '\n', encoding='utf8')


if __name__ == '__main__':
    for name, args in FLUIDS.items():
        paint(name, *args)
        print(name)
