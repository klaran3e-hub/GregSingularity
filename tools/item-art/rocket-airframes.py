"""Bake the Tier II–VII Forge models from the original spacecraft profiles."""
from math import atan2, cos, hypot, pi, sin, sqrt
from pathlib import Path
import json

ASSETS = Path(__file__).resolve().parents[2] / 'pack/overrides/kubejs/assets'
EARLY_SHIPS = tuple(f'tier_{tier}_rocket' for tier in range(2, 5))
SHIPS = (*EARLY_SHIPS, 'surveyor', 'courier', 'freighter')
# The standing dimensions match the entity envelopes in FieldworkSpace.
DIMENSIONS = dict(zip(SHIPS, ((9.5, 3.0), (11, 3.45), (12.5, 3.9),
                              (14, 4.4), (15.75, 4.9), (17.5, 5.4))))
# Each tile is a hand-painted 16x16 material in the ship's 160px skin.
MATERIALS = ('skin', 'plate', 'enamel', 'stripe', 'graphite', 'ceramic', 'ribs',
             'exhaust', 'throat', 'silver', 'sensor', 'glass', 'glass_edge',
             'hatch', 'cargo', 'latch', 'amber', 'mark', 'vents', 'foil', 'cap',
             'heatshield', 'cream', 'label', 'warning', 'port', 'spine', 'radiator', 'engine_core')


def coords(angle, radial, y, tangent=0):
    return (sin(angle)*radial + cos(angle)*tangent, y,
            cos(angle)*radial - sin(angle)*tangent)


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


def delta(a, b):
    return tuple(x-y for x,y in zip(a,b))


def unit(a):
    length=sqrt(sum(x*x for x in a))
    if length < 1e-7:
        raise ValueError('Degenerate model face')
    return tuple(x/length for x in a)


class Airframe:
    def __init__(self, name):
        self.name=name
        self.points={}
        self.uvs={}
        self.normals={}
        self.faces=[]
        self.hatch_faces=[]
        self.engine_faces=[]
        self.legs=[]
        self.shoes=[]
        self.joints=[]
        self.nozzles=[]

    @staticmethod
    def index(table, values):
        key=tuple(round(x,6) for x in values)
        return table.setdefault(key,len(table)+1)

    def face(self, points, material):
        if len(points)>4:
            for i in range(1,len(points)-1):
                self.face((points[0],points[i],points[i+1]),material)
            return
        normal=unit(cross(delta(points[1],points[0]),delta(points[2],points[0])))
        n=self.index(self.normals,normal)
        tile=MATERIALS.index(material)
        vertices=[]
        for pos,(u,v) in zip(points, ((0,1),(1,1),(1,0),(0,0))):
            j=self.index(self.points,(pos[0]/16+.5,pos[1]/16,pos[2]/16+.5))
            # flip_v in the Forge OBJ loader converts Wavefront's lower-left UV origin.
            t=self.index(self.uvs,(((tile%10)*16+.3+15.4*u)/160,
                                   1-((tile//10)*16+.3+15.4*v)/160))
            vertices.append(f'{j}/{t}/{n}')
        self.faces.append('f '+' '.join(vertices))

    def lathe(self, x, z, rings, sides=10, rotation=0, top=True, bottom=True):
        # Row material paints the wall up to the next row. Radius may shrink or flare.
        curves=[[(x+r*sin(rotation+2*pi*(i-.5)/sides),y,z+r*cos(rotation+2*pi*(i-.5)/sides))
                 for i in range(sides)] for y,r,_ in rings]
        for k in range(len(rings)-1):
            skin=rings[k][2]
            for i in range(sides):
                j=(i+1)%sides
                self.face((curves[k][i],curves[k][j],curves[k+1][j],curves[k+1][i]),
                          skin[i%len(skin)] if isinstance(skin,tuple) else skin)
        for curve,paint,is_top in ((curves[0],rings[0][2],False),(curves[-1],rings[-1][2],True)):
            if (is_top and not top) or (not is_top and not bottom):
                continue
            c=(x,curve[0][1],z)
            for i in range(sides):
                a,b=curve[i],curve[(i+1)%sides]
                self.face((c,a,b) if is_top else (c,b,a),paint if isinstance(paint,str) else paint[0])

    def solid(self, left, right, cap, edge):
        # Parallel end loops in the same order, wound outward using the solid's centre.
        all_points=left+right
        center=tuple(sum(p[k] for p in all_points)/len(all_points) for k in range(3))
        def finish(face,mat):
            normal=cross(delta(face[1],face[0]),delta(face[2],face[0]))
            if sum(a*b for a,b in zip(normal,delta(face[0],center)))<0:
                face=list(reversed(face))
            self.face(face,mat)
        finish(left,cap);finish(right,cap)
        for i in range(len(left)):
            j=(i+1)%len(left)
            finish([left[i],left[j],right[j],right[i]],edge)

    def plate(self, a, rad, y, width, height, depth, front, side='graphite', tangent=0, taper=0):
        # A hatch or tile lies on a faceted side. Taper follows sloping cabin glazing.
        layers=[]
        for r in (rad,rad+depth):
            layers.append([coords(a,r,y,tangent-width/2),coords(a,r,y,tangent+width/2),
                           coords(a,r+taper,y+height,tangent+width/2),coords(a,r+taper,y+height,tangent-width/2)])
        self.solid(*layers,front,side)

    def swept(self, a, profile, width, side, edge, offset=0):
        layers=[[coords(a,r,y,t) for r,y in profile] for t in (offset-width/2,offset+width/2)]
        self.solid(*layers,side,edge)

    def hatch(self, radius, y, width, height, depth, rim='graphite'):
        self.plate(0,radius-.12,y-.14,width+.2,height+.28,.18,'vents',rim)
        first=len(self.faces)
        self.plate(0,radius,y,width,height,depth,'hatch',rim)
        self.hatch_faces.extend(self.faces[first:])
        del self.faces[first:]

    def strut(self, start, end, radius, skin, sides=5):
        direction=unit(delta(end,start))
        u=unit(cross(direction,(1,0,0) if abs(direction[0])<.86 else (0,0,1)))
        v=cross(direction,u)
        def ring(p):
            return [tuple(p[k]+radius*(u[k]*cos(2*pi*i/sides)+v[k]*sin(2*pi*i/sides)) for k in range(3)) for i in range(sides)]
        self.solid(ring(start),ring(end),skin,skin)

    def leg(self, start, shoe_start, pivot, ankle):
        self.legs.append(self.faces[start:shoe_start])
        self.shoes.append(self.faces[shoe_start:])
        del self.faces[start:]
        self.joints.append((pivot, ankle))

    def save(self, folder, height, width):
        bottom = min(y for _, y, _ in self.points)
        top = max(y for _, y, _ in self.points)
        radius = max(hypot(x - .5, z - .5) for x, _, z in self.points)
        vertical = height / (top - bottom)
        horizontal = (width - .04) / (2 * radius)
        points = [(.5 + (x - .5) * horizontal, (y - bottom) * vertical,
                   .5 + (z - .5) * horizontal) for x, y, z in self.points]
        normals = [unit((x / horizontal, y / vertical, z / horizontal)) for x, y, z in self.normals]
        fmt=lambda q:' '.join(f'{x:.6f}'.rstrip('0').rstrip('.') or '0' for x in q)
        rows=['# Original GTIBD spacecraft. Coordinates are in Minecraft blocks.',
              f'mtllib {self.name}.mtl']
        for prefix,table in [('v', points), ('vt', self.uvs), ('vn', normals)]:
            rows.extend(prefix+' '+fmt(k) for k in table)
        rows+=['g airframe','usemtl hull',*self.faces,
               'g access_hatch','usemtl hull',*self.hatch_faces,
               'g engine_core','usemtl hull',*self.engine_faces]
        for i, faces in enumerate(self.legs):
            rows.extend((f'g gear_{i}', 'usemtl hull', *faces))
        for i, faces in enumerate(self.shoes):
            rows.extend((f'g shoe_{i}', 'usemtl hull', *faces))
        (folder/(self.name+'.obj')).write_text('\n'.join(rows)+'\n',encoding='ascii')
        (folder/(self.name+'.mtl')).write_text(f'newmtl hull\nKd 1 1 1\nmap_Kd gtibd_core:entity/{self.name}\n',encoding='ascii')
        def scaled(p):
            x, y, z = p
            return x * horizontal / 16, (y / 16 - bottom) * vertical, z * horizontal / 16
        joints = [folding_geometry(scaled(hinge), scaled(ankle)) for hinge, ankle in self.joints]
        nozzles = [(*scaled((x, y, z)), radius * horizontal / 16) for x, z, y, radius in self.nozzles]
        return max(vertical, horizontal), joints, nozzles


def engine(ship,x,z,y,r):
    ship.nozzles.append((x, z, y, r))
    # A recessed dark throat is visible from below; no flat cap across the bell.
    ship.lathe(x,z,[(y,r,'silver'),(y+.7,r,'exhaust'),(y+3.6,r*.75,'ribs'),
                    (y+6,r*.47,'graphite'),(y+8,r*.52,'exhaust')],8,bottom=False)
    ship.lathe(x,z,[(y,r,'ceramic'),(y,r*.80,'throat'),(y+3.2,r*.43,'throat')],8,top=False,bottom=False)
    first=len(ship.faces)
    ship.lathe(x,z,[(y+3.2,r*.43,'engine_core'),(y+3.4,r*.34,'engine_core')],8,bottom=False)
    ship.engine_faces.extend(ship.faces[first:])
    del ship.faces[first:]


def landing_leg(ship,a,base,spread):
    first=len(ship.faces)
    joint=coords(a,base,16); knee=coords(a,spread-2,5)
    ankle=coords(a,spread,1.7)
    ship.strut(joint,knee,1.2,'graphite')
    ship.strut(knee,ankle,.85,'silver')
    ship.strut(coords(a,base-.3,15),coords(a,spread-1.2,3.5),.6,'silver')
    shoe_start=len(ship.faces)
    ship.swept(a,[(spread-3,.4),(spread+2.7,.4),(spread+2.1,1.8),(spread-1.6,2.2)],3.5,'graphite','silver')
    ship.leg(first, shoe_start, joint, ankle)


def cockpit(ship,start,r,height,heavy=False):
    n=8 if heavy else 10
    ship.lathe(0,0,[(start,r,'graphite'),(start+1.7,r+0.3,'skin'),
                     (start+4,r,'graphite'),(start+height,r*.71,'skin')],n)
    for i in ([0,1,7,4] if heavy else [0,1,9,4,5,6]):
        a=2*pi*i/n;dist=r*cos(pi/n)
        ship.plate(a,dist-.25,start+4,r*(.68 if heavy else .52),height-5,.55,
                   'glass_edge','graphite',taper=-r*.25)
        ship.plate(a,dist+.34,start+4.9,r*(.55 if heavy else .4),height-6.5,.2,
                   'glass','graphite',taper=-r*.22)


def service_rack(ship, angle, radial, start, end, width):
    """Recessed access panel, exposed lines, and clamps on a flat hull facet."""
    span = end - start
    ship.plate(angle, radial - .15, start, width, span, .54, 'graphite', 'silver')
    ship.plate(angle, radial + .34, start + .45, width - .72, span - .90, .15, 'vents', 'ribs')
    for tangent in (-width * .31, width * .31):
        ship.strut(coords(angle, radial + .63, start + .7, tangent),
                   coords(angle, radial + .63, end - .55, tangent), .27, 'silver', 4)
    for y in (start + 1.1, start + span * .5, end - 1.3):
        ship.plate(angle, radial + .52, y, width - .28, .62, .38, 'latch', 'graphite')
    ship.plate(angle, radial + .51, end - .9, .50, .45, .20, 'amber')


def structural_bands(ship, radius, sides, levels):
    for y in levels:
        ship.lathe(0, 0, [(y, radius + .05, 'graphite'), (y + .4, radius + .38, 'ribs'),
                            (y + 1, radius + .38, 'silver'), (y + 1.35, radius + .05, 'silver')],
                   sides, top=False, bottom=False)


def transfer_rocket(ship):
    ship.lathe(0,0,[(8,4.6,'heatshield'),(14,5.6,'ribs'),(18,6.7,'stripe'),(22,6.7,'plate'),
                    (37,6.7,'skin'),(43,6.3,'cream'),(52,6.3,'skin')],10)
    cockpit(ship,52,6.3,9)
    ship.lathe(0,0,[(61,4.5,'cream'),(67,3.9,'plate'),(72,2.1,'enamel'),(76,.55,'cap')],10)
    engine(ship,0,0,.5,4.6)
    for i in range(3):
        a=2*pi*i/3+pi/3
        x,_,z=coords(a,8.1,0)
        ship.lathe(x,z,[(5,2.1,'graphite'),(11,2.6,'plate'),(31,2.6,'enamel'),
                        (37,2.35,'stripe'),(42,1.6,'silver'),(45,.65,'cap')],8)
        engine(ship,x,z,.65,1.9)
        first=len(ship.faces)
        joint, ankle = coords(a,6,11), coords(a,12.4,1.4)
        ship.strut(joint,ankle,.65,'graphite')
        shoe_start=len(ship.faces)
        ship.plate(a,11.4,.4,2.9,1.1,2,'silver')
        ship.leg(first, shoe_start, joint, ankle)
    ship.hatch(6.36,32,4.25,8,.6)
    ship.plate(0,6.12,44,4.3,5,.4,'mark')
    for a in (pi*.78,pi*1.22):
        ship.plate(a,6.3,30,1.85,11.6,.8,'spine','silver')
        ship.plate(a,5.9,46,1.7,3.6,.65,'amber','graphite')
    structural_bands(ship, 6.7, 10, (23.4, 35.5))
    for a in (pi * .4, pi * 1.6):
        service_rack(ship, a, 6.34, 25.5, 34.8, 2.50)


def expedition_rocket(ship):
    ship.lathe(0,0,[(8,6,'heatshield'),(14,7.7,'ribs'),(21,7.7,'plate'),(28,7.6,'enamel'),
                    (43,7.6,'skin'),(49,7.4,'stripe'),(55,7.1,'graphite')],10)
    cockpit(ship,55,7.1,10)
    ship.lathe(0,0,[(65,5.1,'cream'),(72,4.7,'plate'),(77,3.6,'enamel'),
                    (82,2.4,'silver'),(84,.8,'cap')],10)
    engine(ship,0,0,.5,5.7)
    for a in (pi/2,3*pi/2):
        ship.swept(a,[(6.9,9),(14.9,3),(16,8),(14.8,24),(8,43),(6.9,41)],2.8,'enamel','silver')
        ship.swept(a,[(9,16),(12.8,11),(12.9,18),(8,32)],3.0,'heatshield','graphite')
        ship.plate(a,7.35,39,3.9,10,.56,'radiator','silver')
    for a in (pi/4,3*pi/4,5*pi/4,7*pi/4):
        first=len(ship.faces)
        joint, ankle = coords(a,7,15), coords(a,12.6,2.2)
        ship.strut(joint,ankle,.85,'graphite')
        shoe_start=len(ship.faces)
        ship.plate(a,11.4,.4,2.8,1.8,2,'silver')
        ship.leg(first, shoe_start, joint, ankle)
    ship.hatch(7.27,36,4.7,8.4,.7)
    ship.plate(0,7.08,47.6,4.75,5.25,.45,'mark')
    ship.plate(pi,6.91,42,4.5,8.7,1.1,'foil','silver')
    ship.plate(pi,7.98,44,3.1,4.3,.4,'sensor','glass_edge')
    structural_bands(ship, 7.6, 10, (29.5, 40.9))
    for a in (pi * .4, pi * 1.6):
        service_rack(ship, a, 7.20, 31.5, 40.3, 2.80)


def long_range_rocket(ship):
    ship.lathe(0,0,[(8,6,'heatshield'),(16,7.7,'ribs'),(21,8.2,'enamel'),(28,8.2,'plate'),
                    (49,8.2,'skin'),(53,8.1,'cream'),(60,8,'graphite')],10)
    cockpit(ship,60,8,10)
    ship.lathe(0,0,[(70,5.7,'cream'),(76,5.2,'silver'),(83,3.25,'enamel'),
                    (87,1.9,'stripe'),(90,.55,'cap')],10)
    engine(ship,0,0,.6,5.9)
    for i in range(4):
        a=pi/4+i*pi/2
        x,_,z=coords(a,10.35,0)
        ship.lathe(x,z,[(7,2.7,'graphite'),(16,3.15,'plate'),(41,3.15,'enamel'),
                        (49,2.74,'stripe'),(56,1.8,'silver'),(59,.6,'cap')],8)
        engine(ship,x,z,.75,2.55)
        ship.swept(a,[(8,13),(14.7,7),(15,16),(13,25),(8,27)],2.2,'heatshield','silver')
        ship.swept(a,[(8,44),(12.6,38),(13.4,41),(10.8,52),(8,51)],2,'radiator','silver')
        first=len(ship.faces)
        joint, ankle = coords(a,7.5,14), coords(a,15.2,1.9)
        ship.strut(joint,ankle,.78,'graphite')
        shoe_start=len(ship.faces)
        ship.plate(a,14.1,.4,3,1.4,2,'silver')
        ship.leg(first, shoe_start, joint, ankle)
    ship.hatch(7.8,38,5.55,9.4,.68,'silver')
    ship.plate(0,7.72,51,5.3,6,.5,'mark')
    for a in (pi/2,3*pi/2):
        ship.plate(a,7.78,29,3.7,15.5,1.0,'radiator','silver')
        ship.strut(coords(a,7.98,47),coords(a,7.76,60),.48,'silver')
    structural_bands(ship, 8.2, 10, (24.5, 46.4))
    for a in (pi * .2, pi * 1.8):
        service_rack(ship, a, 7.83, 26.2, 42.6, 3.05)


def survey(ship):
    ship.lathe(0,0,[(9,5,'graphite'),(13,8,'heatshield'),(19,9,'ribs'),(22,10,'stripe'),
        (25,10,'plate'),(41,10,'enamel'),(44,10,'skin'),(57,9,'graphite'),(59,9,'cream')],10)
    cockpit(ship,59,9,10)
    ship.lathe(0,0,[(69,6.5,'cream'),(76,5.2,'stripe'),(78.5,4.7,'enamel'),(86,2.1,'graphite'),
                     (88,1.4,'silver'),(91,1.1,'cap')],10)
    ship.lathe(0,0,[(91,.9,'silver'),(96,.43,'graphite')],6)
    engine(ship,0,0,1.7,5.4)
    for i in range(3):
        a=2*pi*i/3+pi/3
        ship.swept(a,[(7,15),(17,5),(18.7,6.2),(16.9,20),(9,36),(7,35)],2,'enamel','silver')
        ship.swept(a,[(12,12),(16.5,8.4),(17,14),(12,22.5)],2.25,'stripe','graphite')
        x,_,z=coords(a,11,0)
        ship.lathe(x,z,[(6.4,2.8,'graphite'),(10,3.1,'skin'),(18,3.1,'enamel'),(22,1.2,'cap')],8)
        engine(ship,x,z,3,2.7)
        landing_leg(ship,a+pi/3,7.8,17.5)
    ship.hatch(9.45,28,5.6,8.8,.6,'silver')
    ship.plate(0,9.2,46,4.8,7.2,.6,'mark')
    # The survey instrument is an off-axis gold foil housing with a recessed optics port.
    a=-pi*.39
    ship.plate(a,8.8,49,5.8,8,1.8,'foil')
    ship.plate(a,10.55,51,3.8,4.1,1.1,'sensor','graphite')
    ship.plate(a,8.7,54.2,1.6,2.4,.62,'latch','graphite')
    ship.strut(coords(a,8.85,55.1),coords(a,8.1,70),.55,'silver')
    for a in (pi*.62,pi*1.22):
        ship.plate(a,9.35,26,2.1,18,.95,'spine','graphite')
    structural_bands(ship, 10, 10, (25.7, 38.6))
    service_rack(ship, pi * .4, 9.5, 27.8, 37.5, 3.2)
    ship.plate(pi, 8.55, 55.8, 3.7, 3.2, .65, 'sensor', 'foil')


def courier(ship):
    ship.lathe(0,0,[(8,5.2,'graphite'),(15,8.2,'ribs'),(20,9,'skin'),(29,9.6,'enamel'),
        (33,9.8,'graphite'),(37,9.8,'cream'),(56,9,'stripe'),(59,8.7,'plate'),
        (67,8.4,'graphite')],10)
    cockpit(ship,67,8.7,11)
    ship.lathe(0,0,[(78,6.2,'skin'),(85,5.5,'enamel'),(91,3.9,'cream'),
                     (98,1.6,'graphite'),(103,.65,'silver')],10)
    engine(ship,0,0,2,5.3)
    for sign in (-1,1):
        a=sign*pi/2
        x=sign*13
        # High-mounted twin transfer tanks and swept stabilisers make a forked profile.
        ship.lathe(x,0,[(11,3.3,'graphite'),(16,4.7,'ribs'),(20,5.1,'enamel'),
             (26,5.1,'cream'),(45,5.1,'plate'),(58,4.8,'graphite'),(60,4.8,'enamel'),
             (66,3.4,'cream'),(73,1.1,'cap')],8)
        engine(ship,x,0,3.2,4.4)
        ship.swept(a,[(6.8,24),(14,15),(15,20),(9.5,43),(7.8,45)],4,'graphite','silver')
        ship.swept(a,[(13,13),(22.3,5.5),(22.8,8.4),(19.3,24),(15,36),(13,30)],2.3,'enamel','silver')
        ship.swept(a,[(17,15),(21.5,9),(20.8,15),(17,23)],2.6,'cream','graphite')
    for a in (pi/4,3*pi/4,5*pi/4,7*pi/4):
        landing_leg(ship,a,8,15.8)
    ship.hatch(8.85,42,6.2,10,1)
    ship.plate(0,9,53,5,6,.85,'mark')
    for a in (pi*.83,pi*1.17):
        ship.plate(a,8.8,38,4.3,17,1.0,'radiator','silver')
    for a in (0,pi):
        ship.swept(a,[(8,18),(13,10),(13,17),(8,29)],1.8,'graphite','silver')
    structural_bands(ship, 9.8, 10, (34.5,))
    for a in (pi * .2, pi * 1.8):
        service_rack(ship, a, 9.03, 39.5, 53.0, 3.4)


def freighter(ship):
    ship.lathe(0,0,[(9,7,'graphite'),(15,10,'ribs'),(21,11,'heatshield'),
        (26,11.5,'enamel'),(30,11.5,'plate'),(43,11.5,'graphite'),(46,12,'cargo'),
        (64,12,'graphite'),(67,11.6,'skin'),(75,11,'stripe'),(78,11,'graphite')],8)
    cockpit(ship,78,11.2,12,True)
    ship.lathe(0,0,[(90,8,'skin'),(93,8.2,'stripe'),(96,7.8,'cream'),(102,5.3,'plate'),
                     (107,3.4,'graphite'),(109,3.5,'silver'),(111,2.6,'cap'),
                     (111.28,1.03,'graphite'),(111.72,.74,'ribs'),(114.6,.51,'silver'),(115,.43,'enamel')],8)
    engine(ship,0,0,2,6.1)
    for a in (pi/4,3*pi/4,5*pi/4,7*pi/4):
        x,_,z=coords(a,15.6,0)
        ship.lathe(x,z,[(8,3.1,'graphite'),(13,4.8,'ribs'),(17,5.5,'enamel'),(22,5.3,'plate'),
            (36,5.1,'enamel'),(39,5.1,'cream'),(46,4.8,'graphite'),(49,4,'silver'),(54,1.6,'cap')],8)
        engine(ship,x,z,2,4.8)
        ship.swept(a,[(7.5,19),(16,11),(16,23),(10.5,39),(8.4,40)],4.1,'graphite','silver')
        landing_leg(ship,a,14.3,22.2)
    # The two removable cargo saddles have locking shoes at both ends and diagonal tie braces.
    for a in (pi/2,-pi/2):
        ship.plate(a,9,40,12.6,29,5.5,'cargo','graphite')
        ship.plate(a,14.55,43.6,11.4,21.6,1.4,'cargo','silver')
        for y in (41.7,64):
            ship.plate(a,14.45,y,13.1,3.7,2.2,'latch','enamel')
        for t0,t1 in [(-5.2,5.2),(5.2,-5.2)]:
            ship.strut(coords(a,16.3,46,t0),coords(a,16.3,62.5,t1),.72,'silver',4)
    ship.hatch(11.2,48,8.4,13,1.5)
    ship.plate(0,10.8,70,6.8,5.5,.9,'mark')
    for a in (pi*.76,pi*1.24):
        ship.plate(a,11.1,48,3.3,15,1.2,'vents','silver')
    structural_bands(ship, 12, 8, (46.8, 60.9))
    for a in (pi / 4, 7 * pi / 4):
        service_rack(ship, a, 11.13, 49.5, 61.5, 3.8)


# Keep the original carry scale and center the hull above Ad Astra's raised arms.
# Minecraft mirrors this transform for the left hand.
DISPLAY_FRAMING = {
    'tier_2_rocket': (0.209, -5.43, 0.179, 0.314),
    'tier_3_rocket': (0.192, -5.62, 0.168, 0.302),
    'tier_4_rocket': (0.181, -5.74, 0.159, 0.292),
    'surveyor': (0.172, -5.83, 0.15, 0.283),
    'courier': (0.16, -5.91, 0.14, 0.264),
    'freighter': (0.143, -6.03, 0.125, 0.237),
}
GUI_FRAMING = {
    'tier_2_rocket': ([1.55, -3.42, 2.25], 0.215),
    'tier_3_rocket': ([1.62, -3.65, 2.30], 0.196),
    'tier_4_rocket': ([1.68, -3.79, 2.38], 0.184),
    'surveyor': ([1.51, -3.96, 2.43], 0.1747),
    'courier': ([1.72, -4.36, 2.64], 0.1671),
    'freighter': ([1.76, -4.12, 2.6], 0.1471),
}


def item_model(name, mesh, world_scale):
    texture = f'gtibd_core:entity/{name}'
    gui_origin, gui_scale = GUI_FRAMING[name]
    ground, frame_height, frame, head = DISPLAY_FRAMING[name]
    display = {
        'gui': {'rotation': [-41, -170, -26], 'translation': gui_origin, 'scale': [gui_scale] * 3},
        'ground': {'translation': [0, 1.5, 0], 'scale': [ground] * 3},
        'fixed': {'translation': [0, frame_height, 0], 'scale': [frame] * 3},
        'head': {'translation': [0, 8, 0], 'scale': [head] * 3},
    }
    for transform in display.values():
        transform['scale'] = [round(value / world_scale, 5) for value in transform['scale']]
    # RocketCarry anchors the third-person model directly to the player.
    hidden = {'elements': [], 'textures': {'particle': texture}}
    return {
        'loader': 'forge:separate_transforms',
        'gui_light': 'front',
        'textures': {'particle': texture},
        'base': {**mesh, 'gui_light': 'front', 'textures': {'particle': texture}, 'display': display},
        'perspectives': {
            'firstperson_righthand': hidden,
            'firstperson_lefthand': hidden,
            'thirdperson_righthand': hidden,
            'thirdperson_lefthand': hidden,
        },
    }


def folding_geometry(hinge, ankle):
    x, y, z = hinge
    r = hypot(x, z)
    # The ankle ends directly above the hinge. Its own pivot straightens the shoe against the hull.
    outward = (ankle[0] * x + ankle[2] * z) / r - r
    return (*hinge, *ankle, atan2(outward, ankle[1] - y))


def tier_one_gear(folder):
    """Split the foot plates of the existing Tier I mesh and measure its actual joints."""
    name = 'tier_1_rocket'
    model = folder / f'{name}.obj'
    rows = model.read_text(encoding='ascii').splitlines()
    points = []
    groups = {}
    group = None
    for row in rows:
        if row.startswith('v '):
            x, y, z = map(float, row.split()[1:])
            points.append((x - .5, y, z - .5))
        if row.startswith('g '):
            group = row[2:]
            groups[group] = []
        if row.startswith('f '):
            groups[group].append(row)

    names = ('port', 'center', 'starboard')
    if 'port_shoe' not in groups:
        for side in reversed(names):
            gear = side + '_gear'
            shoe = side + '_shoe'
            plate = groups[gear][-6:]
            start = rows.index(plate[0], rows.index(f'g {gear}') + 1)
            rows[start:start] = [f'g {shoe}', 'usemtl hull']
            groups[shoe] = plate
            groups[gear] = groups[gear][:-6]
        model.write_text('\n'.join(rows) + '\n', encoding='ascii')

    def vertices(faces):
        indices = {int(part.split('/')[0]) - 1 for face in faces for part in face.split()[1:]}
        return [points[i] for i in sorted(indices)]

    def center(points):
        return tuple(sum(values) / len(values) for values in zip(*points))

    pivots = []
    for side in names:
        strut = vertices(groups[side + '_gear'])
        low, high = min(p[1] for p in strut), max(p[1] for p in strut)
        hinge = center([p for p in strut if p[1] > high - .07])
        ankle = center([p for p in strut if p[1] < low + .05])
        pivots.append(folding_geometry(hinge, ankle))

    base = json.loads((folder / f'{name}_body.json').read_text(encoding='utf8'))
    part_groups = {'body': ('airframe', 'airframe_details'), 'hatch': ('access_hatch',),
                   'engine': ('engine_core',)}
    part_groups.update({f'{side}_{part}': (f'{side}_{part}',)
                        for side in names for part in ('gear', 'shoe')})
    all_groups = sorted({group for visible in part_groups.values() for group in visible})
    for part, visible in part_groups.items():
        visibility = {group: False for group in all_groups if group not in visible}
        (folder / f'{name}_{part}.json').write_text(
            json.dumps({**base, 'visibility': visibility}, indent=2) + '\n', encoding='utf8')
    return pivots


def build():
    folder=ASSETS/'gtibd_core/models/vehicle'
    folder.mkdir(parents=True,exist_ok=True)
    crafts=(transfer_rocket,expedition_rocket,long_range_rocket,survey,courier,freighter)
    gear_pivots=[tier_one_gear(folder)]
    nozzle_ports=[[(0, .025837, 0, .456)]]
    for name,draw in zip(SHIPS,crafts):
        ship = Airframe(name)
        draw(ship)
        world_scale, pivots, nozzles = ship.save(folder, *DIMENSIONS[name])
        gear_pivots.append(pivots)
        nozzle_ports.append(nozzles)
        obj={'loader':'forge:obj','model':f'gtibd_core:models/vehicle/{name}.obj',
             'automatic_culling':False,'shade_quads':True,'flip_v':True,'emissive_ambient':False}
        (folder/f'{name}.json').write_text(json.dumps(obj,indent=2)+'\n',encoding='utf8')
        moving_parts = {'body':'airframe','hatch':'access_hatch','engine':'engine_core'}
        moving_parts.update({f'gear_{i}': f'gear_{i}' for i in range(len(ship.legs))})
        moving_parts.update({f'shoe_{i}': f'shoe_{i}' for i in range(len(ship.shoes))})
        for suffix,group in moving_parts.items():
            part = {**obj, 'visibility': {other: False for other in moving_parts.values() if other != group},
                    'textures': {'particle': f'gtibd_core:entity/{name}'}}
            (folder/f'{name}_{suffix}.json').write_text(json.dumps(part,indent=2)+'\n',encoding='utf8')
        model = item_model(name, obj, world_scale)
        namespace = 'ad_astra' if name in EARLY_SHIPS else 'gtibd_core'
        item_folder = ASSETS/f'{namespace}/models/item'
        item_folder.mkdir(parents=True,exist_ok=True)
        (item_folder/f'{name}.json').write_text(json.dumps(model,indent=2)+'\n',encoding='utf8')
        count = len(ship.faces) + len(ship.hatch_faces) + len(ship.engine_faces)
        count += sum(map(len, ship.legs)) + sum(map(len, ship.shoes))
        print(name, count, 'faces;',len(ship.points),'welded vertices')
    atlas=ASSETS/'minecraft/atlases/blocks.json'
    atlas.parent.mkdir(parents=True,exist_ok=True)
    cfg=json.loads(atlas.read_text(encoding='utf8')) if atlas.exists() else {'sources':[]}
    for name in SHIPS:
        entry={'type':'minecraft:single','resource':'gtibd_core:entity/'+name}
        if entry not in cfg['sources']:cfg['sources'].append(entry)
    atlas.write_text(json.dumps(cfg,indent=2)+'\n',encoding='utf8')
    geometry = Path(__file__).resolve().parents[2] / 'addons/gtibd-core/RocketGearGeometry.java'
    lines = ['package gtibd.addon;', '', '// Generated by tools/item-art/rocket-airframes.py from the actual meshes.',
             'final class RocketGearGeometry {',
             '    record Pivot(float x, float y, float z, float ankleX, float ankleY, float ankleZ, float foldAngle) {}',
             '    record Nozzle(float x, float y, float z, float radius) {}',
             '    static final Pivot[][] BY_TIER = {']
    for pivots in gear_pivots:
        args = ('new Pivot(' + ', '.join(f'{n:.6f}f' for n in pivot) + ')' for pivot in pivots)
        lines.append('        {' + ', '.join(args) + '},')
    lines.extend(('    };', '    static final Nozzle[][] NOZZLES = {'))
    for nozzles in nozzle_ports:
        args = ('new Nozzle(' + ', '.join(f'{n:.6f}f' for n in port) + ')' for port in nozzles)
        lines.append('        {' + ', '.join(args) + '},')
    lines.extend(('    };', '    private RocketGearGeometry() {}', '}', ''))
    geometry.write_text('\n'.join(lines), encoding='utf8')


if __name__=='__main__':
    build()
