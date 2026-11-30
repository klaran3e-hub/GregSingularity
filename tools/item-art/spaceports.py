"""Generate the seven integrated GregSingularity gantries and their original metal atlases."""

from math import ceil, cos, pi, sin, sqrt
from pathlib import Path
from random import Random
import json
import re

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[2] / 'addons' / 'gtibd-core'
ASSETS = ROOT / 'resources' / 'assets'
CORE = ASSETS / 'gtibd_core'
ASTRA = ASSETS / 'ad_astra'
LOOT = ROOT / 'resources' / 'data' / 'ad_astra' / 'loot_tables' / 'blocks'
LAYOUT_PATTERN = r'new Layout\((\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+),\s*(\d+),\s*(\d+)\)'
LAYOUTS = re.findall(LAYOUT_PATTERN, (ROOT / 'Spaceport.java').read_text(encoding='utf-8'))
PARTS = ('apron', 'table', 'mast', 'terminal')
ROMAN = ('I', 'II', 'III', 'IV', 'V', 'VI', 'VII')
ACCENTS = [(178, 125, 54), (177, 166, 110), (76, 146, 143), (132, 103, 159),
           (182, 141, 70), (171, 99, 66), (58, 130, 141)]
PAINTS = ('foot', 'panel', 'beam', 'bracket', 'dark', 'accent', 'yellow', 'zinc', 'rib',
          'ceramic', 'rubber', 'oil', 'glass', 'screen', 'switches', 'mint', 'alarm',
          'numbers', 'deck', 'grate', 'seal', 'vent', 'patina', 'caution', 'white')

ROCKET_MODELS = Path(__file__).resolve().parents[2] / 'pack/overrides/kubejs/assets/gtibd_core/models/vehicle'
AIRFRAMES = ('tier_1_rocket', 'tier_2_rocket', 'tier_3_rocket', 'tier_4_rocket', 'surveyor', 'courier', 'freighter')
FOOT_PATTERN = ((3, 60), (3, 60), (4, 45), (4, 45), (3, 0), (4, 45), (4, 45))
DECK_HEIGHT = .375
SHOE_TRAVEL = .44
ATLAS_SIZE = 256
CELL = 32
GUTTER = 8


class Hull:
    def __init__(self, name):
        positions, self.faces = [], []
        for row in (ROCKET_MODELS / (name + '.obj')).read_text(encoding='ascii').splitlines():
            fields = row.split()
            if fields and fields[0] == 'v':
                x, y, z = map(float, fields[1:])
                positions.append((x - .5, y, z - .5))
            if fields and fields[0] == 'f':
                self.faces.append([positions[int(point.split('/')[0]) - 1] for point in fields[1:]])

    def slices(self, height):
        segments = []
        for face in self.faces:
            edge = []
            for a, b in zip(face, face[1:] + face[:1]):
                if (a[1] <= height) == (b[1] <= height):
                    continue
                part = (height - a[1]) / (b[1] - a[1])
                edge.append((a[0] + (b[0] - a[0]) * part, a[2] + (b[2] - a[2]) * part))
            if len(edge) == 2:
                segments.append(edge)
        return segments

    @staticmethod
    def radius(section, x, z):
        hits = []
        for a, b in section:
            dx, dz = b[0] - a[0], b[1] - a[1]
            determinant = dx * z - dz * x
            if abs(determinant) < 1e-7:
                continue
            k = (a[1] * x - a[0] * z) / determinant
            if -1e-7 <= k <= 1.0000001:
                hits.append((a[0] + k * dx) * x + (a[1] + k * dz) * z)
        return max(hits)

    def foot_surface(self, x, z):
        heights = []
        for face in self.faces:
            a = face[0]
            for b, c in zip(face[1:-1], face[2:]):
                vx, vz = b[0] - a[0], b[2] - a[2]
                wx, wz = c[0] - a[0], c[2] - a[2]
                determinant = vx * wz - vz * wx
                if abs(determinant) < 1e-8:
                    continue
                u = ((x - a[0]) * wz - (z - a[2]) * wx) / determinant
                v = (vx * (z - a[2]) - vz * (x - a[0])) / determinant
                if min(u, v) >= -1e-6 and u + v <= 1.000001:
                    y = a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])
                    if .04 < y < .32:
                        heights.append(y)
        return min(heights)


def fitting(tier, height):
    hull = Hull(AIRFRAMES[tier - 1])
    feet, first = FOOT_PATTERN[tier - 1]
    angle = first * pi / 180
    footprint = hull.slices(.047)
    contact = Hull.radius(footprint, sin(angle), cos(angle)) - .08
    foot_height = hull.foot_surface(contact * sin(angle), contact * cos(angle))
    neck = hull.slices(height - DECK_HEIGHT)
    edge = max(Hull.radius(neck, cos(i * pi / 12), sin(i * pi / 12)) for i in range(24))
    return hull, feet, first, contact, foot_height, edge + .115, -(edge + .30)


def write_fittings(profiles):
    target = ROOT / 'SpaceportFittings.java'
    rows = ['package gtibd.addon;', '', '// Generated from the shipped rocket OBJ meshes by tools/item-art/spaceports.py.',
            'final class SpaceportFittings {',
            '    record Profile(int feet, int azimuth, double contact, double footHeight, double fork, double hingeZ) {}',
            '    static final Profile[] BY_TIER = {']
    for _, feet, angle, r, y, fork, z in profiles:
        rows.append(f'        new Profile({feet}, {angle}, {r:.5f}, {y:.5f}, {fork:.5f}, {z:.5f}),')
    rows.extend(['    };', '', '    private SpaceportFittings() {}', '}'])
    target.write_text('\n'.join(rows) + '\n', encoding='ascii')



def put(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')


def minus(a, b):
    return tuple(x - y for x, y in zip(a, b))


def plus(a, b):
    return tuple(x + y for x, y in zip(a, b))


def times(vector, k):
    return tuple(k * x for x in vector)


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def unit(vector):
    return times(vector, 1 / sqrt(dot(vector, vector)))


class Mesh:
    def __init__(self):
        self.points, self.uvs, self.normals, self.faces = {}, {}, {}, []

    @staticmethod
    def index(table, row):
        key = tuple(round(value, 6) for value in row)
        return table.setdefault(key, len(table) + 1)

    def face(self, points, paint, center=None, uv_points=None):
        normal = unit(cross(minus(points[1], points[0]), minus(points[2], points[0])))
        if center and dot(normal, minus(points[0], center)) < 0:
            points = points[::-1]
            normal = times(normal, -1)
        if len(points) > 4:
            right = unit(minus(points[1], points[0]))
            up = cross(normal, right)
            projected = [(dot(point, right), dot(point, up)) for point in points]
            u_values, v_values = zip(*projected)
            u0, v0 = min(u_values), min(v_values)
            width, height = max(u_values) - u0, max(v_values) - v0
            planar_uv = [((u - u0) / width, (v - v0) / height) for u, v in projected]
            for i in range(1, len(points) - 1):
                self.face((points[0], points[i], points[i + 1]), paint,
                          uv_points=(planar_uv[0], planar_uv[i], planar_uv[i + 1]))
            return
        texture = PAINTS.index(paint)
        n = self.index(self.normals, normal)
        indices = []
        for p, (u, v) in zip(points, uv_points or [(0, 1), (1, 1), (1, 0), (0, 0)]):
            pos = self.index(self.points, tuple(value + .5 for value in p))
            offset = GUTTER + .5
            uv = self.index(self.uvs, (((texture % 8) * CELL + offset + u * 15) / ATLAS_SIZE,
                                      1 - ((texture // 8) * CELL + offset + v * 15) / ATLAS_SIZE))
            indices.append(f'{pos}/{uv}/{n}')
        self.faces.append('f ' + ' '.join(indices))

    def solid(self, a, b, paint, cap=None):
        middle = times(tuple(map(sum, zip(*(a + b)))), 1 / (len(a) + len(b)))
        self.face(a, cap or paint, middle)
        self.face(b, cap or paint, middle)
        for i in range(len(a)):
            j = (i + 1) % len(a)
            self.face((a[i], a[j], b[j], b[i]), paint, middle)

    def box(self, x, y, z, X, Y, Z, paint, top=None, front=None):
        center = ((x + X) / 2, (y + Y) / 2, (z + Z) / 2)
        a, b, c, d = (x, y, z), (X, y, z), (X, y, Z), (x, y, Z)
        e, f, g, h = (x, Y, z), (X, Y, z), (X, Y, Z), (x, Y, Z)
        for points, color in [((a, b, c, d), paint), ((e, f, g, h), top or paint),
                              ((a, b, f, e), paint), ((d, c, g, h), front or paint),
                              ((a, d, h, e), paint), ((b, c, g, f), paint)]:
            self.face(points, color, center)

    def beam(self, a, b, width, height, paint, cap=None):
        direction = unit(minus(b, a))
        reference = (0, 1, 0) if abs(direction[1]) < .91 else (0, 0, 1)
        across = times(unit(cross(direction, reference)), width / 2)
        up = times(unit(cross(across, direction)), height / 2)
        corners = [plus(times(across, u), times(up, v)) for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
        # Subdivide only the outside faces so the steel does not stretch and there are no internal coplanar caps.
        segments = ceil(sqrt(dot(minus(b, a), minus(b, a))) / 1.20)
        rings = [[plus(plus(a, times(minus(b, a), i / segments)), corner) for corner in corners]
                 for i in range(segments + 1)]
        middle = times(plus(a, b), .5)
        self.face(rings[0], cap or paint, middle)
        self.face(rings[-1], cap or paint, middle)
        for start, end in zip(rings, rings[1:]):
            for i, j in ((0, 1), (1, 2), (2, 3), (3, 0)):
                self.face((start[i], start[j], end[j], end[i]), paint, middle)

    def cylinder(self, a, b, radius, paint, cap=None, sides=8):
        direction = unit(minus(b, a))
        reference = (0, 1, 0) if abs(direction[1]) < .91 else (0, 0, 1)
        across = times(unit(cross(direction, reference)), radius)
        normal = times(unit(cross(across, direction)), radius)
        corners = [plus(times(across, cos(i * 2 * pi / sides)), times(normal, sin(i * 2 * pi / sides)))
                   for i in range(sides)]
        self.solid([plus(a, corner) for corner in corners], [plus(b, corner) for corner in corners], paint, cap)

    def write(self, tier, name):
        folder = CORE / 'models' / 'spaceport' / f'tier_{tier}'
        folder.mkdir(parents=True, exist_ok=True)
        rows = [f'mtllib {name}.mtl']
        for key, entries in [('v', self.points), ('vt', self.uvs), ('vn', self.normals)]:
            rows.extend(key + ' ' + ' '.join(f'{v:.6g}' for v in entry) for entry in entries)
        rows.extend(['g assembly', 'usemtl structure', *self.faces])
        (folder / f'{name}.obj').write_text('\n'.join(rows) + '\n', encoding='ascii')
        (folder / f'{name}.mtl').write_text(
            f'newmtl structure\nKd 1 1 1\nmap_Kd gtibd_core:block/spaceport/tier_{tier}\n', encoding='ascii')
        put(folder / f'{name}.json', {
            'loader': 'forge:obj', 'model': f'gtibd_core:models/spaceport/tier_{tier}/{name}.obj',
            'flip_v': True, 'automatic_culling': False, 'shade_quads': True,
            'textures': {'particle': f'gtibd_core:block/spaceport/tier_{tier}'},
        })


def atlas(tier):
    metal = {
        'foot': (43, 50, 57), 'panel': (83, 98, 105), 'beam': (107, 121, 129),
        'bracket': (67, 81, 92), 'dark': (31, 39, 44), 'accent': ACCENTS[tier - 1],
        'yellow': (218, 166, 78), 'zinc': (151, 165, 167), 'rib': (84, 97, 105),
        'ceramic': (131, 111, 91), 'rubber': (40, 44, 47), 'oil': (57, 69, 67),
        'glass': (15, 39, 47), 'screen': (21, 52, 58), 'switches': (41, 50, 54),
        'mint': (129, 217, 188), 'alarm': (240, 97, 61), 'numbers': (47, 57, 59),
        'deck': (103, 114, 118), 'grate': (66, 77, 84), 'seal': (37, 45, 49),
        'vent': (55, 64, 65), 'patina': (99, 86, 65), 'caution': (206, 153, 67),
        'white': (181, 185, 178),
    }
    texture = Image.new('RGB', (ATLAS_SIZE, ATLAS_SIZE), metal['foot'])
    for i, key in enumerate(PAINTS):
        base = metal[key]
        rng = Random(i * 71 + 2)
        tile = Image.new('RGB', (16, 16))
        for y in range(16):
            for x in range(16):
                grain = rng.randrange(-3, 4) + (4 if y % 3 == 0 else 0)
                if key in {'panel', 'deck', 'foot', 'numbers', 'bracket', 'glass'}:
                    grain += 12 if y == 1 else -13 if y == 14 else 0
                if key in {'beam', 'zinc'}:
                    grain += 17 if x in (1, 2) else -14 if x in (12, 13) else 0
                if key in {'rib', 'vent', 'rubber', 'grate'}:
                    grain += -22 if y % 4 in (1, 2) else 9
                if key == 'caution' and ((x - y) % 8) < 3:
                    tile.putpixel((x, y), (31 + grain, 36 + grain, 39 + grain))
                else:
                    tile.putpixel((x, y), tuple(max(0, min(255, ch + grain)) for ch in base))
        d = ImageDraw.Draw(tile)
        lighter = tuple(min(255, n + 30) for n in base)
        darker = tuple(max(0, n - 34) for n in base)
        if key == 'beam':
            # Lattice girder: chords along both edges with X bracing between them.
            d.line((0, 0, 15, 0), fill=lighter); d.line((0, 15, 15, 15), fill=darker)
            d.line((0, 1, 15, 14), fill=darker); d.line((0, 14, 15, 1), fill=darker)
            d.line((1, 1, 14, 14), fill=lighter); d.line((1, 13, 14, 0), fill=lighter)
            for x, y in ((2, 7), (13, 7)):
                d.point((x, y), fill=(41, 48, 54)); d.point((x, y - 1), fill=(162, 171, 166))
        if key == 'grate':
            # Open walkway grating: slots with a lit upper lip.
            for y in range(1, 16, 4):
                for x in range(1, 16, 5):
                    d.rectangle((x, y, x + 3, y + 1), fill=(22, 26, 29))
                    d.line((x, y - 1, x + 3, y - 1), fill=lighter)
        if key == 'deck':
            # Diamond tread plate with scorch marks from launches.
            for y in range(1, 16, 4):
                for x in range(1 + (y // 4) % 2 * 2, 16, 4):
                    d.point((x, y), fill=lighter); d.point((x + 1, y + 1), fill=darker)
            for _ in range(9):
                x, y = rng.randrange(16), rng.randrange(16)
                d.point((x, y), fill=(36, 34, 33))
                if x < 15: d.point((x + 1, y), fill=(52, 50, 48))
        if key == 'caution':
            # Worn leading edge on the hazard stripes.
            d.line((0, 0, 15, 0), fill=(236, 196, 104))
        if key in {'foot', 'panel', 'bracket'}:
            d.line((0, 0, 15, 0), fill=lighter); d.line((0, 0, 0, 15), fill=lighter)
            d.line((0, 15, 15, 15), fill=darker); d.line((15, 0, 15, 15), fill=darker)
        if key == 'foot':
            # Soot settles on the footing nearest the exhaust.
            for _ in range(14):
                x, y = rng.randrange(16), rng.randrange(8, 16)
                d.point((x, y), fill=tuple(max(0, n - 22) for n in base))
        if key == 'zinc':
            # Galvanised spangle.
            for _ in range(10):
                x, y = rng.randrange(1, 15), rng.randrange(1, 15)
                d.point((x, y), fill=lighter)
        if key in {'panel', 'foot', 'deck', 'caution', 'ceramic', 'bracket'}:
            for x, y in [(2, 2), (13, 2), (2, 13), (13, 13)]:
                d.point((x, y), fill=(41, 48, 54))
                d.point((x, y - 1), fill=(162, 171, 166))
        if key == 'screen':
            d.rectangle((1, 1, 14, 14), outline=(56, 125, 123))
            d.line([(2, 10), (4, 8), (7, 8), (9, 4), (11, 9), (13, 6)], fill=(105, 196, 171))
            d.line((2, 12, 9, 12), fill=(70, 146, 130))
            d.point((12, 12), fill=(233, 159, 57))
        if key == 'switches':
            for j in range(3):
                for k in range(4):
                    x, y = 2 + 3 * k, 2 + 4 * j
                    d.rectangle((x, y, x + 1, y + 1), fill=(142, 154, 152) if j else (78, 150, 144))
        if key == 'numbers':
            widths = {'I': 1, 'V': 3}
            letters = ROMAN[tier - 1]
            cursor = (16 - sum(widths[letter] + 1 for letter in letters) + 1) // 2
            for letter in letters:
                if letter == 'I':
                    d.line((cursor, 4, cursor, 11), fill=(224, 218, 192))
                else:
                    d.line([(cursor, 4), (cursor + 1, 11), (cursor + 2, 4)], fill=(224, 218, 192))
                cursor += widths[letter] + 1
        if key in {'mint', 'alarm'}:
            d.rectangle((3, 3, 12, 12), outline=tuple(min(255, n + 18) for n in base))
            d.rectangle((6, 6, 9, 9), fill=tuple(min(255, n + 35) for n in base))
        # Extrude the edge pixels into the padding so mipmaps keep the same material at each border.
        padded = Image.new('RGB', (CELL, CELL))
        for y in range(CELL):
            for x in range(CELL):
                padded.putpixel((x, y), tile.getpixel((min(15, max(0, x - GUTTER)),
                                                       min(15, max(0, y - GUTTER)))))
        texture.paste(padded, (i % 8 * CELL, i // 8 * CELL))
    target = CORE / 'textures' / 'block' / 'spaceport' / f'tier_{tier}.png'
    target.parent.mkdir(parents=True, exist_ok=True)
    texture.save(target)


def console(mesh, x, z):
    mesh.box(x - .43, .25, z - .37, x + .43, .39, z + .37, 'dark', 'beam')
    mesh.box(x - .34, .39, z - .30, x + .34, 1.04, z + .30, 'panel', 'bracket', 'vent')
    a = [(x - .37, 1.04, z - .34), (x - .37, 1.04, z + .37),
         (x - .37, 1.23, z + .29), (x - .37, 1.49, z - .27)]
    b = [(x + .37, y, Z) for _, y, Z in a]
    mesh.solid(a, b, 'bracket', 'panel')
    # Insets are flush with the sloped housing. Its skirt and bottom are closed faces.
    mesh.face(((x - .28, 1.470, z - .22), (x + .28, 1.470, z - .22),
               (x + .28, 1.322, z + .10), (x - .28, 1.322, z + .10)), 'screen', (x, 1.04, z))
    mesh.face(((x - .22, 1.308, z + .13), (x + .22, 1.308, z + .13),
               (x + .22, 1.252, z + .25), (x - .22, 1.252, z + .25)), 'switches', (x, 1.04, z))
    mesh.box(x - .15, .78, z + .30, x + .15, .98, z + .316, 'numbers')
    for dx in (-.36, .29):
        mesh.box(x + dx, .45, z + .300, x + dx + .07, .96, z + .311, 'caution')
    mesh.cylinder((x + .20, 1.38, z - .27), (x + .20, 1.64, z - .27), .022, 'zinc', sides=6)


def platform(mesh, deck, half, tower_back):
    edge = half + .50
    mesh.box(-edge, 0, -edge, edge, .168, edge, 'foot', 'dark')
    for i in range(-half, half + 1):
        for j in range(-half, half + 1):
            x, z = i - .5, j - .5
            surface = .25
            material = 'panel'
            if abs(i) <= deck // 2 and abs(j) <= deck // 2:
                surface, material = .375, 'deck'
                if abs(i) < deck // 2 and abs(j) < deck // 2:
                    surface, material = .226, 'ceramic'
                elif abs(i) == deck // 2 and abs(j) == deck // 2:
                    material = 'caution'
            elif abs(i) == deck // 2 + 1 and j == deck // 2:
                surface, material = .222, 'vent'
            elif abs(i) == half or abs(j) == half:
                material = 'bracket' if (i + j) % 3 else 'beam'
            mesh.box(x + .008, .1675, z + .008, x + .992, surface, z + .992, 'bracket', material)
    # Recessed flame channel. There is a steel floor beneath the grating and no external sky gap.
    flue = (deck - 2) / 2
    for i in range(1, (deck - 2) * 7):
        x = -flue + i / 7
        mesh.box(x - .021, .284, -flue + .012, x + .021, .373, flue - .012, 'grate')
    for j in range(1, deck - 2):
        z = -flue + j
        mesh.box(-flue + .012, .270, z - .035, flue - .012, .346, z + .035, 'beam')
    for side in (-1, 1):
        for offset in range(-half + 1, half):
            mesh.box(side * (edge - .043) - .017, .059, offset - .31,
                     side * (edge - .043) + .017, .193, offset + .31, 'zinc')
        pipe_x = side * (deck / 2 + .34)
        mesh.cylinder((pipe_x, .300, -tower_back + .32), (pipe_x, .300, deck / 2 - 1.0),
                      .045, 'oil', 'zinc', sides=6)
        for j in range(-deck // 2 + 1, deck // 2):
            mesh.box(pipe_x - .078, .249, j - .053, pipe_x + .078, .368, j + .053, 'bracket')
        for z in (-edge + .26, edge - .26):
            xx = side * (edge - .26)
            mesh.box(xx - .104, .249, z - .104, xx + .104, .359, z + .104, 'dark', 'beam')
    place = half - 1
    console(mesh, place, place)


def tower_footing(mesh, back, width):
    p = (width - 1) * .5
    w = .395 if width == 1 else .84
    z = -back
    mesh.box(p - w - .24, .249, z - .52, p + w + .24, .392, z + .52, 'foot', 'rib')
    mesh.cylinder((p-w-.25,.72,z), (p+w+.25,.72,z), .15, 'bracket', 'zinc', sides=12)
    for side in (-1, 1):
        x = p + side*(w+.16)
        inner = p + side*(w-.02)
        mesh.box(x - .157, .338, z - .39, x + .157, .525, z + .39, 'dark', 'panel')
        mesh.beam((x, .46, z - .30), (x, .753, z), .22, .197, 'bracket')
        mesh.beam((x, .46, z + .34), (x, .753, z), .22, .197, 'bracket')
        mesh.cylinder((min(x,inner)-.055,.72,z),(max(x,inner)+.055,.72,z), .211,
                      'bracket', 'zinc', sides=12)
        mesh.box(x-.208,.246,z+.92,x+.208,.412,z+1.38,'foot','rib')
        mesh.beam((x,.37,z+1.34),(x,.51,z+1.15),.20,.19,'bracket')
        mesh.cylinder((x-.162,.53,z+1.15),(x+.162,.53,z+1.15),.116,'dark','zinc',sides=10)
        for dx in (-.139,.139):
            for dz in (.991,1.30):
                mesh.cylinder((x+dx,.406,z+dz),(x+dx,.446,z+dz),.026,'bracket','zinc',sides=6)


def tower_geometry(mesh, tier, tower, arm, back, width):
    p = (width - 1) * .5
    w = .395 if width == 1 else .84
    z0 = -back
    z = .39
    color = 'beam' if tier < 6 else 'panel'
    corners = [(p - w, z0 - z), (p + w, z0 - z), (p + w, z0 + z), (p - w, z0 + z)]
    for x, q in corners:
        size = .073 if width == 1 else .098
        mesh.beam((x, .65, q), (x, tower - .07, q), size * 2, size * 2, color, 'zinc')
        mesh.beam((x, .79, q), (x, .72, z0), .19, .188, 'dark')
    for section in range(tower):
        low = max(.74, section + .06)
        high = section + .88
        for n in range(4):
            x, q = corners[n]
            X, Q = corners[(n + 1) % 4]
            signx = -1 if (x + X) / 2 < p else 1
            signz = -1 if (q + Q) / 2 < z0 else 1
            dx, dz = (.025 * signx, 0) if x == X else (0, .025 * signz)
            mesh.beam((x, low, q), (X, low, Q), .105, .10, color)
            mesh.beam((x + dx, low + .06, q + dz), (X + dx, high, Q + dz), .066, .055, 'bracket')
            if tier <= 2 or n != 2 or section % 3:
                mesh.beam((X - dx, low + .06, Q - dz), (x - dx, high, q - dz), .056, .050, 'zinc')
        if section and section % (4 if tier <= 3 else 3) == 0:
            mesh.box(p - w - .06, low - .10, z0 - .47, p + w + .06, low, z0 + .46, 'rib', 'grate')
    mesh.box(p - w - .07, tower - .14, z0 - .49, p + w + .07, tower, z0 + .48, 'bracket', 'grate', 'accent')

    for side in (-1, 1):
        x = p + side*(w+.16)
        mesh.beam((p+side*w,2.28,z0+.31),(x,2.54,z0+.29),.20,.178,'dark')
        mesh.beam((p+side*w,2.78,z0+.31),(x,2.54,z0+.29),.167,.143,'bracket')
        mesh.cylinder((x-.147,2.54,z0+.29),(x+.147,2.54,z0+.29),.103,'dark','zinc',sides=10)

    # Ladder, power trunk, upper frame, and roof antennas.
    ladder_x = p - w * .46
    for side in (-1, 1):
        mesh.box(ladder_x + side * .125 - .026, .82, z0 - .48,
                 ladder_x + side * .125 + .026, tower - .17, z0 - .42, 'zinc')
    for idx in range(4, tower * 4 - 1):
        y = idx / 4
        mesh.box(ladder_x - .13, y, z0 - .476, ladder_x + .13, y + .037, z0 - .44, 'dark')
    mesh.cylinder((p + w - .14, .76, z0 - .45), (p + w - .14, tower - .38, z0 - .45), .041, 'rubber', sides=6)
    mesh.box(-.57, arm - .38, z0 + .24, p + .62, arm - .23, z0 + .70, 'dark', 'rib')
    mesh.beam((p - w, arm - .76, z0 + .32), (-.42, arm - .27, z0 + .65), .13, .15, 'bracket')
    mesh.beam((p + w, arm - .76, z0 + .32), (.46, arm - .27, z0 + .65), .13, .15, 'bracket')
    mesh.cylinder((0, arm - .29, z0 + .48), (0, arm + .29, z0 + .48), .246, 'bracket', 'zinc', sides=12)
    mesh.box(p - w * .6, arm - .88, z0 + .37, p + w * .6, arm - .60, z0 + .45, 'numbers', 'beam')
    mesh.cylinder((p + w * .33, tower - .35, z0 + .05), (p + w * .33, tower + .23, z0 + .05), .023, 'zinc', sides=6)
    mesh.cylinder((0,tower,z0-.026),(0,tower+.12,z0-.026),.095,'dark','zinc',sides=8)
    if tier >= 4:
        mesh.cylinder((p - w / 2, tower - .28, z0 - .17), (p - w / 2, tower + .27, z0 - .17), .028, 'zinc', sides=6)
        mesh.beam((p - w / 2 - .16, tower + .15, z0 - .17), (p - w / 2 + .16, tower + .15, z0 - .17), .025, .026, 'dark')


def radial_mount(angle, radius):
    return sin(angle) * radius, 0, cos(angle) * radius


def fasten_ground(mesh, feet, first, contact):
    for i in range(feet):
        angle = (first + i * 360 / feet) * pi / 180
        middle = contact + .31
        a = plus(radial_mount(angle, middle - .22), (0, .311, 0))
        b = plus(radial_mount(angle, middle + .77), (0, .311, 0))
        mesh.beam(a, b, .45, .133, 'foot')
        for side in (-1, 1):
            tangent = (cos(angle) * side * .14, 0, -sin(angle) * side * .14)
            a = plus(radial_mount(angle, middle - .16), tangent)
            b = plus(radial_mount(angle, middle + .63), tangent)
            mesh.beam(plus(a, (0, .403, 0)), plus(b, (0, .403, 0)), .056, .05, 'zinc')
            mesh.beam(plus(a, (0, .377, 0)), plus(b, (0, .377, 0)), .105, .043, 'dark')
        for offset in (.02, .37, .60):
            axle = radial_mount(angle, middle + offset)
            across = (cos(angle) * .18, .398, -sin(angle) * .18)
            mesh.beam(plus(axle, across), plus(axle, (-across[0], across[1], -across[2])),
                      .12, .056, 'bracket')
        tail = radial_mount(angle, middle + .70)
        mesh.cylinder(plus(tail, (0, .375, 0)), plus(tail, (0, .47, 0)), .10, 'dark', 'zinc', sides=8)


def full_jaw(mesh, rings):
    # One continuous forged casting. The inner face carries a separate material for its contact liner.
    for a, b in zip(rings, rings[1:]):
        for i, paint in enumerate(('accent', 'zinc', 'accent', 'rubber')):
            j = (i + 1) % 4
            face = (a[i], a[j], b[j], b[i])
            section_mid = times(tuple(map(sum, zip(*(a + b)))), 1 / 8)
            mesh.face(face, paint, section_mid)
    for ring, neighbour in ((rings[0], rings[1]), (rings[-1], rings[-2])):
        mesh.face(ring, 'bracket', times(tuple(map(sum, zip(*neighbour))), .25))


def upper_parts(height, back, profile, dual):
    hull, _, _, _, _, fork, hinge_z = profile
    body, left, right = Mesh(), Mesh(), Mesh()
    tip = hinge_z - (-back + .48)
    body.cylinder((0, -.24, 0), (0, .20, 0), .265, 'dark', 'zinc', sides=12)
    for side in (-1, 1):
        x = side * fork
        body.beam((x, -.026, .02), (x, -.026, tip), .177, .267, 'bracket')
        body.beam((x, .134, .03), (x, .134, tip), .205, .056, 'zinc')
        body.beam((x, -.179, .03), (x, -.179, tip), .205, .044, 'beam')
        trim = x + side * .091
        body.beam((trim, -.041, .06), (trim, -.041, tip - .055), .026, .101, 'accent')
        body.cylinder((x, -.23, tip), (x, .222, tip), .142, 'bracket', 'zinc', sides=10)
        body.beam((side * .19, -.085, .07), (x, -.085, tip * .24), .136, .12, 'bracket')
    for z in (.02, tip * .42, tip * .81, tip + .10):
        body.beam((-fork, -.09, z), (fork, -.09, z), .163, .145, 'dark')
    body.box(-.11, -.35, tip + .26, .11, -.16, tip + .49, 'bracket', 'vent')
    body.box(-.23, -.35, .39, -.10, -.235, .56, 'dark', 'zinc')
    for side, jaw in [(-1, left), (1, right)]:
        center = side * fork
        jaw.cylinder((0, -.241, 0), (0, .239, 0), .115, 'zinc', 'dark', sides=10)
        jaw.beam((0, 0, .04), (side * .105, 0, -.25), .116, .115, 'bracket')
        top_y, bottom_y = .104, -.107
        sections = [hull.slices(height - DECK_HEIGHT + y) for y in (bottom_y, top_y)]
        rings = [[(side * .061, bottom_y, .015), (side * .182, bottom_y, .015),
                  (side * .182, top_y, .015), (side * .061, top_y, .015)]]
        for angle in (range(-60, 0, 4) if dual else range(-36, 66, 4)):
            theta = angle * pi / 180
            x, z = side * cos(theta), sin(theta)
            lower, upper = (Hull.radius(section, x, z) for section in sections)
            # A thin running clearance keeps the contact liner outside the docked hull.
            inner_pad, thickness = .012, .146
            rings.append([((lower + inner_pad) * x - center, bottom_y, (lower + inner_pad) * z - hinge_z),
                          ((lower + thickness) * x - center, bottom_y, (lower + thickness) * z - hinge_z),
                          ((upper + thickness) * x - center, top_y, (upper + thickness) * z - hinge_z),
                          ((upper + inner_pad) * x - center, top_y, (upper + inner_pad) * z - hinge_z)])
        full_jaw(jaw, rings)
    return body, left, right


def clamp_carriage(foot_height):
    body = Mesh()
    body.box(-.125, .047, -.182, .125, .146, .247, 'bracket', 'rib')
    body.box(-.13, .102, -.165, .13, foot_height + .075, .13, 'dark', 'accent')
    body.cylinder((-.159, foot_height + .095, 0), (.159, foot_height + .095, 0), .077, 'zinc', 'bracket', sides=8)
    return body


def clamp_model():
    clamp = Mesh()
    profile = [( .09, -.025), (.05, .09), (-.11, .119), (-.37, .059), (-.399, -.064), (-.253, -.094), (-.075, -.066)]
    a = [(-.10, y, z) for z, y in profile]
    b = [( .10, y, z) for z, y in profile]
    clamp.solid(a, b, 'accent', 'bracket')
    clamp.box(-.067, -.098, -.363, .067, -.077, -.265, 'rubber')
    clamp.cylinder((-.11, 0, 0), (.11, 0, 0), .062, 'zinc', 'dark', sides=8)
    return clamp


def linear_actuator(radius, color, cap):
    model = Mesh()
    model.cylinder((0, 0, 0), (0, 0, 1), radius, color, cap, sides=8)
    return model


def vent_frame(mesh, deck):
    x = deck / 2 + .32
    z = deck / 2 - .44
    for side in (-1, 1):
        cx = side * x
        mesh.box(cx-.337,.226,z-.29,cx+.337,.248,z+.29,'dark')
        for dx in (-.31,.31):
            mesh.box(cx+dx-.036,.249,z-.31,cx+dx+.036,.322,z+.31,'bracket','zinc')
        for dz in (-.287,.287):
            mesh.box(cx-.26,.249,z+dz-.035,cx+.26,.322,z+dz+.035,'bracket','zinc')


def relief_louver():
    model = Mesh()
    model.box(-.271, -.019, -.055, .271, .018, .055, 'rib', 'dark')
    model.cylinder((-.29, 0, -.04), (.29, 0, -.04), .022, 'zinc', sides=6)
    return model


def console_guard():
    model = Mesh()
    model.box(-.296, -.023, -.05, .296, .035, .37, 'dark', 'bracket')
    model.box(-.217, .034, .076, .217, .046, .29, 'accent', 'rib')
    model.cylinder((-.32, 0, 0), (.32, 0, 0), .043, 'bracket', 'zinc', sides=8)
    model.box(-.113, .037, .251, .113, .075, .299, 'caution', 'zinc')
    return model


def beacon_rotor():
    model = Mesh()
    for side in (-1, 1):
        model.box(-.025, -.018, side*.075-.019, .025, .093, side*.075+.019, 'alarm')
    return model

def signal_model(half, paint):
    model = Mesh()
    for x in (-half - .24, half + .24):
        for z in (-half - .24, half + .24):
            model.box(x - .066, .358, z - .066, x + .066, .419, z + .066, paint)
    return model



def inventory_model(tier, tower_width):
    model = Mesh()
    height = .52 + tier * .036
    w = .112 if tower_width == 1 else .144
    back = -.28
    model.box(-.47, -.43, -.42, .47, -.35, .44, 'foot', 'beam')
    model.box(-.41, -.35, -.36, .41, -.29, .41, 'bracket', 'deck')
    model.box(-.24, -.29, -.10, .25, -.277, .34, 'dark', 'grate')
    for x in (-.31, .31):
        model.box(x - .04, -.29, .285, x + .04, -.24, .36, 'yellow', 'mint')
    pult_x = .296
    model.box(pult_x - .07, -.289, -.005, pult_x + .07, -.16, .135, 'panel', 'screen', 'numbers')
    for post in ((back, -back) if tier >= 4 else (back,)):
        for x in (-w, w):
            for z in (post - .06, post + .06):
                model.box(x-.027, -.29, z-.025, x+.027, height, z+.025, 'beam', 'zinc')
            toward_center = -1 if post > 0 else 1
            model.beam((x,-.265,post+toward_center*.14),(x,-.075,post+toward_center*.03),
                       .044,.039,'dark')
        step = (height + .29) / 5
        for i in range(5):
            y = -.29 + i * step
            for z in (post - .076, post + .076):
                model.beam((-w, y, z), (w, y + step, z), .032, .031, 'zinc')
                model.beam((w, y, z + .011), (-w, y + step, z + .011), .029, .028, 'bracket')
            model.box(-w-.01, y, post-.084, w+.01, y+.02, post+.084, 'bracket')
        model.box(-w-.034,height,post-.09,w+.034,height+.034,post+.09,'rib','beam','numbers')
        model.box(-.021,height+.034,post-.024,.021,height+.069,post+.022,'alarm')
        arm_y = height - .18
        forward = 1 if post < 0 else -1
        arm_end = -.048 if tier >= 4 else .146
        model.cylinder((0, arm_y - .04, post+forward*.083), (0, arm_y+.047, post+forward*.083),
                       .081, 'dark', 'beam', sides=6)
        for side in (-1, 1):
            x = side * .081
            model.beam((x,arm_y,post+forward*.073),(x,arm_y,arm_end*forward),.045,.072,'accent')
            model.beam((x,arm_y,arm_end*forward),(side*.114,arm_y,(arm_end+.045)*forward),.052,.052,'zinc')
            model.beam((side*.114,arm_y,(arm_end+.045)*forward),
                       (side*.086,arm_y,(arm_end+.078)*forward),.045,.051,'accent')
    model.write(tier, 'inventory')
    return {
        'loader': 'forge:obj', 'model': f'gtibd_core:models/spaceport/tier_{tier}/inventory.obj',
        'flip_v': True, 'automatic_culling': False, 'shade_quads': True, 'gui_light': 'front',
        'textures': {'particle': f'gtibd_core:block/spaceport/tier_{tier}'},
        'display': {
            'gui': {'rotation': [25, 143, 0], 'translation': [0, -1.75, 0], 'scale': [.84, .84, .84]},
            'ground': {'translation': [0, 2.4, 0], 'scale': [.43, .43, .43]},
            'fixed': {'rotation': [3, 130, 0], 'translation': [0, -1.5, 0], 'scale': [.70, .70, .70]},
            'thirdperson_righthand': {'rotation': [20, 40, 0], 'translation': [0, 1.1, 0], 'scale': [.49, .49, .49]},
            'thirdperson_lefthand': {'rotation': [20, 40, 0], 'translation': [0, 1.1, 0], 'scale': [.49, .49, .49]},
            'firstperson_righthand': {'rotation': [7, 137, 0], 'translation': [1.5, 2.5, 0], 'scale': [.48, .48, .48]},
            'firstperson_lefthand': {'rotation': [7, 137, 0], 'translation': [1.5, 2.5, 0], 'scale': [.48, .48, .48]},
        },
    }

def items_and_blockstates(tier, tower_width):
    name = f'gregsingularity_launch_pad_tier_{tier}'
    put(ASTRA / 'blockstates' / f'{name}.json', {
        'variants': {f'facing={name}': {'model': f'gtibd_core:spaceport/tier_{tier}/particle'}
                     for name in ('north', 'south', 'west', 'east')}
    })
    put(CORE / 'models' / 'spaceport' / f'tier_{tier}' / 'particle.json', {
        'textures': {'particle': f'gtibd_core:block/spaceport/tier_{tier}'}, 'elements': []
    })
    put(ASTRA / 'models' / 'item' / f'{name}.json', inventory_model(tier, tower_width))
    put(LOOT / f'{name}.json', {
        'type': 'minecraft:block',
        'pools': [{'rolls': 1, 'entries': [{'type': 'minecraft:item', 'name': 'ad_astra:' + name}],
                   'conditions': [{'condition': 'minecraft:survives_explosion'}]}],
    })


def main():
    if len(LAYOUTS) != 7:
        raise ValueError('Expected the seven current launch layouts')
    profiles = []
    for entry in LAYOUTS:
        tier, deck, footprint, height = map(int, entry[:4])
        hinge = float(entry[4])
        back, width = map(int, entry[5:])
        half = footprint // 2
        atlas(tier)
        structure = Mesh()
        platform(structure, deck, half, back)
        mast, footing = Mesh(), Mesh()
        tower_geometry(mast, tier, height, hinge, back, width)
        tower_footing(footing, back, width)
        mast.write(tier, 'tower')
        footing.write(tier, 'tower_footing')
        profile = fitting(tier, hinge)
        profiles.append(profile)
        _, feet, first, contact, foot_height, _, _ = profile
        fasten_ground(structure, feet, first, contact)
        vent_frame(structure, deck)
        structure.write(tier, 'structure')
        arm, left, right = upper_parts(hinge, back, profile, tier >= 4)
        for piece, name in [(arm, 'arm'), (left, 'left_jaw'), (right, 'right_jaw'),
                            (clamp_model(), 'clamp'), (clamp_carriage(foot_height), 'carriage'),
                            (linear_actuator(.071, 'dark', 'bracket'), 'piston_barrel'),
                            (linear_actuator(.036, 'zinc', 'bracket'), 'piston_rod'),
                            (relief_louver(), 'louver'), (console_guard(), 'console_guard'),
                            (beacon_rotor(), 'beacon_rotor'),
                            (signal_model(half, 'mint'), 'standby'),
                            (signal_model(half, 'alarm'), 'alarm')]:
            piece.write(tier, name)
        items_and_blockstates(tier, width)
        print(f'Tier {tier}: {len(structure.faces)} static faces, {footprint}x{footprint}, tower {height}')
    write_fittings(profiles)
    for part in PARTS:
        put(ASTRA / 'blockstates' / f'gregsingularity_spaceport_{part}.json',
            {'variants': {'': {'model': 'gtibd_core:spaceport/tier_1/particle'}}})


if __name__ == '__main__':
    main()
