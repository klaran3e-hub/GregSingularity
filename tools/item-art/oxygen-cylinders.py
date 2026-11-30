"""Generate the seven low-poly oxygen cylinder models and their material atlases."""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import json

from PIL import Image, ImageDraw


ASSETS = Path(__file__).resolve().parents[2] / 'addons/gtibd-core/resources/assets'
VEHICLES = ASSETS / 'gtibd_core/models/equipment'
TEXTURES = ASSETS / 'gtibd_core/textures/block/oxygen'
ITEMS = ASSETS / 'ad_astra/models/item'
NAMES = ['gregsingularity_oxygen_cylinder', 'gregsingularity_reinforced_oxygen_cylinder',
         *(f'gregsingularity_oxygen_cylinder_tier_{tier}' for tier in range(3, 8))]
ALLOYS = ((114,131,135),(126,148,155),(101,115,131),(159,151,133),
          (92,132,115),(99,113,141),(150,161,166))
BANDS = ((180,119,58),(74,150,170),(164,133,78),(131,103,148),
         (198,117,59),(71,173,150),(142,188,205))
# x, z, radius, tank shoulder, shoulder taper, cuts through the band
BODIES = (
    ((.50,.50,.245,.71,.085,1),),
    ((.50,.50,.294,.75,.065,2),),
    ((.37,.50,.128,.79,.045,2),(.63,.50,.128,.79,.045,2)),
    ((.50,.50,.292,.73,.10,3),),
    ((.37,.56,.135,.79,.055,1),(.63,.56,.135,.79,.055,1),(.50,.33,.123,.72,.055,1)),
    ((.33,.50,.160,.79,.044,3),(.67,.50,.160,.79,.044,3)),
    ((.32,.51,.126,.79,.042,2),(.68,.51,.126,.79,.042,2),(.50,.51,.135,.87,.055,3)),
)


class Mesh:
    def __init__(self):
        self.vertices, self.faces = [], []

    def ring(self, x, y, z, r, phase=pi/8):
        out = []
        for side in range(8):
            angle = phase + side * pi/4
            self.vertices.append((x + r*cos(angle), y, z + r*sin(angle)))
            out.append(len(self.vertices))
        return out

    def lathe(self, x, z, rings):
        lower = None
        for y, radius, paint in rings:
            upper = self.ring(x, y, z, radius)
            if lower is None:
                self.faces.append((tuple(upper), paint))
            else:
                for i in range(8):
                    j = (i+1) % 8
                    self.faces.append(((lower[i], upper[i], upper[j], lower[j]), paint))
            lower = upper
        self.faces.append((tuple(reversed(lower)), rings[-1][2]))

    def box(self, left, bottom, front, right, top, back, paint):
        start = len(self.vertices) + 1
        self.vertices.extend(((left,bottom,front),(right,bottom,front),(right,top,front),(left,top,front),
                              (left,bottom,back),(right,bottom,back),(right,top,back),(left,top,back)))
        for a, b, c, d in ((0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5),(3,7,6,2),(0,1,5,4)):
            self.faces.append(((start+a, start+b, start+c, start+d), paint))

    def write(self, name, tier):
        lines = [f'mtllib {name}.mtl']
        lines.extend(f'v {x:.6f} {y:.6f} {z:.6f}' for x,y,z in self.vertices)
        for cell in range(8):
            u,v = cell%4*16, cell//4*16
            lines.extend(f'vt {(u+x)/64:.6f} {1-(v+y)/64:.6f}' for x,y in
                         ((2,14),(2,2),(14,2),(14,14)))
        lines.extend(('g cylinder', 'usemtl alloy'))
        for indices, paint in self.faces:
            faces = [indices] if len(indices) <= 4 else [(indices[0], indices[i], indices[i+1]) for i in range(1,7)]
            lines.extend('f ' + ' '.join(f'{index}/{paint*4+i+1}' for i,index in enumerate(face)) for face in faces)
        (VEHICLES/f'{name}.obj').write_text('\n'.join(lines)+'\n', encoding='ascii')
        (VEHICLES/f'{name}.mtl').write_text(
            f'newmtl alloy\nKd 1 1 1\nmap_Kd gtibd_core:block/oxygen/tier_{tier}\n', encoding='ascii')
        transforms = {
            'gui': {'rotation': [22,-27,0], 'scale': [1.03,1.03,1.03]},
            'ground': {'translation': [0,3,0], 'scale': [.6,.6,.6]},
            'thirdperson_righthand': {'rotation': [10,0,-14], 'translation': [0,3,1], 'scale': [.53,.53,.53]},
            'firstperson_righthand': {'rotation': [0,-21,0], 'translation': [0,1,0], 'scale': [.56,.56,.56]},
            'fixed': {'rotation': [0,180,0], 'scale': [.88,.88,.88]}
        }
        model = {'loader':'forge:obj','model':f'gtibd_core:models/equipment/{name}.obj','flip_v':True,
                 'automatic_culling':False,'shade_quads':True,'gui_light':'side','display':transforms,
                 'textures':{'particle':f'gtibd_core:block/oxygen/tier_{tier}'}}
        (ITEMS/f'{name}.json').write_text(json.dumps(model, indent=2)+'\n', encoding='utf-8')


def paint(tier):
    image = Image.new('RGB', (64,64))
    alloy, band = ALLOYS[tier - 1], BANDS[tier - 1]
    cells = (alloy, band, (45,53,57), (161,171,167), (67,91,90),
             (201,156,72), (120,211,166), (46,61,70))
    rng = Random(1571+tier)
    for i, color in enumerate(cells):
        tile = Image.new('RGB',(16,16))
        for y in range(16):
            for x in range(16):
                light = (6 if x in (4,5) else -8 if x > 11 else 0) + rng.randrange(-3,4)
                tile.putpixel((x,y), tuple(max(0,min(255,c+light)) for c in color))
        if i == 4:
            d = ImageDraw.Draw(tile)
            d.rectangle((2,2,13,13), fill=(32,57,61))
            d.line((5,10,8,6,11,5), fill=(131,219,177), width=1)
            for x in range(4, 5+tier):
                d.point((x,12), fill=(205,170,85))
        image.paste(tile, (i%4*16, i//4*16))
    image.save(TEXTURES / f'tier_{tier}.png')


def main():
    for path in (VEHICLES, TEXTURES, ITEMS):
        path.mkdir(parents=True, exist_ok=True)
    for tier, (name, bodies) in enumerate(zip(NAMES, BODIES), 1):
        mesh = Mesh()
        for x,z,r,top,taper,bands in bodies:
            sections = [(.084,r*.77,2),(.125,r*.96,2),(.163,r,1)]
            for band in range(bands):
                y = .28 + .23*band/(max(1,bands-1))
                sections.extend(((y,r,0),(y+.034,r*1.02,1),(y+.068,r,1)))
            sections.extend(((top-taper,r,0),(top,r*.66,0),(top+.035,r*.38,3)))
            mesh.lathe(x,z,sections)
            mesh.lathe(x,z,((top+.03,.034,3),(top+.115,.034,3),(top+.122,.065,5),
                            (top+.142,.065,5)))
        if tier >= 3:
            mesh.box(.22,.185,.38,.78,.234,.66,2)
            mesh.box(.23,.61,.39,.77,.654,.62,3)
        mesh.box(.405,.53,.5-min(.32,.265 if tier >= 2 else .238),.595,.634,.46,2)
        mesh.box(.425,.545,.5-min(.33,.275 if tier >= 2 else .249),.575,.617,.45,4)
        if tier in (4,6,7):
            mesh.box(.225,.754,.575,.271,.837,.636,3)
            mesh.box(.724,.754,.575,.770,.837,.636,3)
            mesh.box(.227,.828,.575,.770,.881,.636,2)
        mesh.write(name,tier)
        paint(tier)


if __name__ == '__main__':
    main()
