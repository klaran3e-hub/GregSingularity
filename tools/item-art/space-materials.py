"""Paint spacecraft surfaces at the visual pixel scale of Ad Astra and GregTech.

Each ship skin is a 160x160 atlas of 16x16 material tiles in rocket-airframes.MATERIALS order; the OBJ
faces map one whole tile each, so a tile must read well when stretched over a large face.
Running this file repaints all seven atlases (tier I to IV and the three outer-space ships).
"""
from pathlib import Path
import runpy
from PIL import Image,ImageDraw

AIRFRAMES=runpy.run_path(str(Path(__file__).with_name('rocket-airframes.py')))

# Hull metal climbs with the voltage tier that builds the ship; the band colour follows GregTech's tier colours.
SHIPS={
    # name: (hull metal, tier band, trim)
    'tier_1_rocket':((150,150,156),(214,164,58),(196,92,60)),    # steel, HV gold
    'tier_2_rocket':((176,192,206),(150,86,176),(214,164,58)),   # aluminium, EV purple
    'tier_3_rocket':((204,208,214),(62,104,196),(214,170,74)),   # stainless, IV blue
    'tier_4_rocket':((196,176,206),(224,96,150),(222,182,96)),   # titanium, LuV pink
    'surveyor':((184,184,179),(133,82,133),(186,140,75)),        # tungstensteel, LuV
    'courier':((187,196,198),(78,121,80),(179,186,112)),         # HSS, ZPM
    'freighter':((153,162,160),(37,125,134),(219,158,78)),       # naquadah alloy, UV
}
METALS={name:colors[0] for name,colors in SHIPS.items()}
ACCENTS={name:colors[1] for name,colors in SHIPS.items()}
SECOND={name:colors[2] for name,colors in SHIPS.items()}
NUMERALS={'tier_1_rocket':'I','tier_2_rocket':'II','tier_3_rocket':'III','tier_4_rocket':'IV',
          'surveyor':'V','courier':'VI','freighter':'VII'}


def mix(c,b,t):
    return tuple(round(a*(1-t)+z*t) for a,z in zip(c,b))


def shade(c,f):
    return tuple(min(250,max(0,round(x*f))) for x in c)


def grain(x,y,seed):
    """Stable per-pixel noise in -1..1 so repeated faces keep the same brushed-metal speckle."""
    h=(x*73856093)^(y*19349663)^(seed*83492791)
    h=(h^(h>>13))*1274126177&0xffffffff
    return ((h>>8)&255)/127.5-1


def brushed(d,base,seed,amount=.05):
    for y in range(16):
        for x in range(16):
            n=grain(x//2,y,seed)*amount
            d.point((x,y),fill=shade(base,1+n))


def rivet(d,x,y,base,warm):
    d.point((x,y),fill=shade(base,.55));d.point((x-1,y-1),fill=mix(base,warm,.55))


def bevel(d,base,warm,top=.35,bottom=.72):
    d.line((0,0,15,0),fill=mix(base,warm,top));d.line((0,0,0,15),fill=mix(base,warm,top*.7))
    d.line((0,15,15,15),fill=shade(base,bottom));d.line((15,1,15,15),fill=shade(base,bottom+.08))


NUMERAL_STROKES={
    'I':[(7,4,7,11)],
    'V':[(5,4,7,11),(7,11,9,4)],
    'X':[(5,4,9,11),(9,4,5,11)],
}


def draw_numeral(d,text,fill,shadow):
    """Roman numeral 3 to 4 px wide per glyph, centred in the tile."""
    glyph_width={'I':1,'V':5,'X':5}
    width=sum(glyph_width[c] for c in text)+(len(text)-1)
    x=8-width//2-1
    for c in text:
        w=glyph_width[c]
        if c=='I':
            d.line((x+1,5,x+1,11),fill=shadow);d.line((x,4,x,10),fill=fill)
        else:
            a,b=(x,4),(x+w-1,4)
            if c=='V':
                d.line((a[0]+1,5,x+w//2+1,11),fill=shadow);d.line((x+w//2+1,11,b[0]+1,5),fill=shadow)
                d.line((a[0],4,x+w//2,10),fill=fill);d.line((x+w//2,10,b[0],4),fill=fill)
            else:
                d.line((a[0]+1,5,b[0]+1,11),fill=shadow);d.line((b[0]+1,5,a[0]+1,11),fill=shadow)
                d.line((a[0],4,b[0],10),fill=fill);d.line((b[0],4,a[0],10),fill=fill)
        x+=w+1


def tile(name,material,metal,accent):
    ink=(46,52,59);silver=(160,174,177);warm=(220,218,200);gold=SECOND[name]
    seed=sum(ord(c) for c in name+material)
    base={'skin':metal,'plate':mix(metal,silver,.35),'cream':warm,'enamel':accent,
          'stripe':accent,'graphite':(54,62,71),'ceramic':(89,90,88),
          'ribs':(103,113,118),'exhaust':(80,85,91),'throat':(36,35,40),
          'silver':silver,'sensor':(88,74,42),'glass':(55,100,125),
          'glass_edge':(59,71,78),'hatch':(120,132,137),'cargo':mix(metal,accent,.43),
          'latch':(109,124,125),'amber':gold,'mark':metal,'vents':ink,
          'foil':(182,148,92),'cap':silver,'heatshield':(79,76,75),'label':warm,
          'warning':gold,'port':(80,91,95),'spine':(118,131,138),'radiator':(95,110,111),
          'engine_core':(108,67,43)}[material]
    im=Image.new('RGB',(16,16),base);d=ImageDraw.Draw(im)
    hi=mix(base,warm,.32);lo=shade(base,.78);deep=shade(base,.55)

    if material in ('skin','cream','enamel'):
        # Cladding: two staggered panels with a lap seam and a rivet line on each seam.
        brushed(d,base,seed,.035 if material=='skin' else .02)
        for y in (7,):
            d.line((0,y,15,y),fill=deep);d.line((0,y+1,15,y+1),fill=hi)
        d.line((5,0,5,6),fill=lo);d.line((6,0,6,6),fill=hi)
        d.line((11,9,11,15),fill=lo);d.line((12,9,12,15),fill=hi)
        for x in (1,4,9,13):rivet(d,x,5 if x<8 else 5,base,warm)
        for x in (2,8,14):rivet(d,x,11,base,warm)
        bevel(d,base,warm,.25,.8)
        if material=='enamel':
            # Chipped paint shows the metal underneath along the seam.
            for x,y in ((3,8),(9,8),(13,7)):d.point((x,y),fill=shade(metal,.95))
    elif material=='plate':
        # Armour plate: bevelled edge, corner bolts and a doubler patch.
        brushed(d,base,seed,.03)
        d.rectangle((1,1,14,14),outline=lo);d.line((1,1,14,1),fill=hi);d.line((1,1,1,14),fill=hi)
        d.rectangle((4,5,11,10),outline=shade(base,.86));d.line((4,5,11,5),fill=mix(base,warm,.25))
        for x,y in ((3,3),(12,3),(3,12),(12,12)):rivet(d,x,y,base,warm)
        bevel(d,base,warm)
    elif material=='stripe':
        # Tier band in the ship's voltage colour with a light pinstripe and seam rivets.
        d.rectangle((0,0,15,15),fill=metal)
        d.rectangle((0,3,15,12),fill=accent)
        d.line((0,3,15,3),fill=mix(accent,warm,.45));d.line((0,12,15,12),fill=shade(accent,.62))
        d.line((0,5,15,5),fill=gold);d.line((0,10,15,10),fill=gold)
        for x in (2,7,12):rivet(d,x,1,metal,warm);rivet(d,x+1,14,metal,warm)
    elif material in ('ribs','radiator','vents'):
        step=4 if material!='radiator' else 3
        for y in range(1,16,step):
            d.rectangle((1,y,14,y+1),fill=deep);d.line((2,y+2,13,y+2),fill=hi)
        d.line((0,0,0,15),fill=hi);d.line((15,0,15,15),fill=lo)
        if material=='radiator':
            # Heat tint on the hot end of the radiator fins.
            for y in range(0,5):d.line((1,y,14,y),fill=mix(im.getpixel((7,y)),(150,96,70),.28))
    elif material in ('exhaust','ceramic','heatshield'):
        # Nozzle and shield faces: soot builds up toward the rim, with heat colour near the throat.
        for y in range(16):
            t=y/15
            row=mix(base,(30,28,30),t*.55)
            if material=='exhaust':row=mix(row,(170,96,52),max(0,.35-t)*.9)
            d.line((0,y,15,y),fill=row)
        for x in (3,9,14):
            d.line((x,1,x,15),fill=shade(im.getpixel((x,8)),.8))
            d.line((x-1,1,x-1,14),fill=mix(im.getpixel((x-1,8)),warm,.18))
        for i in range(10):
            x=int((grain(i,3,seed)+1)*7.5);y=int((grain(i,9,seed)+1)*5)+8
            d.point((x,y),fill=(26,24,26))
        if material=='heatshield':
            # Hexagonal tile joints.
            for y,off in ((4,0),(9,3),(14,0)):
                d.line((0,y,15,y),fill=shade(base,.5))
                for x in range(off,16,6):d.line((x,y-4,x,y),fill=shade(base,.5))
        if material=='ceramic':d.line((0,0,15,0),fill=mix(base,warm,.3))
    elif material=='throat':
        # Inside of the bell: glowing core fading to scorched metal.
        for y in range(16):
            t=y/15
            d.line((0,y,15,y),fill=mix((255,214,120),(35,32,38),min(1,t*1.6)) if y<10 else mix((35,32,38),(77,61,57),(y-10)/5))
        for x in (4,11):d.line((x,10,x,15),fill=(26,24,28))
    elif material=='engine_core':
        # Combustion chamber banding: white-hot middle, orange to dull red at the ends.
        ramp=[(58,44,48),(78,52,48),(112,62,44),(156,78,42),(206,118,56),(242,170,86),(255,222,150),
              (255,236,190),(250,214,140),(236,160,78),(196,108,50),(146,72,42),(104,58,44),(78,50,48),(62,46,50),(54,42,48)]
        for y,c in enumerate(ramp):d.line((0,y,15,y),fill=c)
        for x in (2,7,12):d.line((x,0,x,15),fill=shade(ramp[0],.85))
    elif material in ('graphite','silver','cap'):
        brushed(d,base,seed,.05)
        bevel(d,base,warm)
        if material=='cap':
            d.ellipse((4,4,11,11),outline=lo);d.point((7,7),fill=hi)
    elif material=='hatch':
        d.rounded_rectangle((1,0,14,15),radius=3,fill=deep)
        d.rounded_rectangle((2,1,13,14),radius=2,fill=hi)
        d.rounded_rectangle((3,2,12,13),radius=1,fill=base)
        # Porthole with glare.
        d.ellipse((5,3,10,8),fill=(40,62,76),outline=ink)
        d.point((6,4),fill=(214,236,240));d.point((7,4),fill=(140,190,204));d.point((6,5),fill=(120,170,186))
        d.rectangle((9,10,12,11),fill=ink);d.point((9,10),fill=(222,186,111));d.line((5,12,7,12),fill=lo)
        for x,y in ((3,3),(12,3),(3,12),(12,12)):rivet(d,x,y,base,warm)
    elif material=='cargo':
        brushed(d,base,seed,.03)
        d.rectangle((1,0,14,15),outline=lo)
        for x in (4,8,12):
            d.line((x,3,x,12),fill=shade(base,.71));d.line((x+1,3,x+1,11),fill=hi)
        for x,y in ((2,2),(13,2),(2,14),(13,14)):rivet(d,x,y,base,warm)
    elif material=='latch':
        d.rectangle((1,3,14,12),fill=ink);d.rectangle((3,2,12,11),fill=hi)
        d.rectangle((4,4,11,9),fill=accent);d.rectangle((6,6,9,12),fill=gold)
        d.point((7,7),fill=warm)
    elif material=='glass':
        # Viewport: dark sky reflection, a bright diagonal glare and a thin frame shadow.
        for y in range(16):d.line((0,y,15,y),fill=mix((70,124,150),(28,52,68),y/15))
        d.polygon([(0,0),(7,0),(0,7)],fill=(117,169,183))
        d.line((1,0,10,0),fill=(196,224,226));d.line((0,1,0,9),fill=(150,196,206))
        d.line((9,2,2,9),fill=(205,232,236));d.line((10,3,3,10),fill=(150,196,206))
        d.line((12,6,6,12),fill=(92,140,160))
        d.line((1,15,15,15),fill=(30,52,64));d.line((15,1,15,15),fill=(36,62,76))
    elif material=='glass_edge':
        d.rectangle((0,0,15,15),fill=base,outline=ink);d.line((1,1,14,1),fill=silver);d.line((1,1,1,14),fill=mix(silver,base,.4))
        for x,y in ((3,3),(12,3),(3,12),(12,12)):rivet(d,x,y,base,warm)
    elif material=='sensor':
        d.ellipse((1,1,14,14),fill=(75,71,62),outline=gold)
        d.ellipse((4,4,11,11),fill=(42,65,74));d.ellipse((5,4,9,8),fill=(102,164,174));d.point((6,5),fill=warm)
    elif material=='foil':
        # Crinkled insulation foil: alternating light and dark facets.
        for y in range(16):
            for x in range(16):
                n=grain(x//3,y//2,seed)
                d.point((x,y),fill=shade(base,1+.18*n))
        d.line([(1,1),(5,6),(2,9),(8,13)],fill=hi);d.line([(12,0),(10,7),(14,13)],fill=lo)
    elif material=='mark':
        # Tier plate: band colour field with the Roman numeral of the ship.
        d.rectangle((0,0,15,15),fill=metal)
        d.rectangle((1,1,14,14),fill=shade(accent,.78))
        d.rectangle((1,1,14,14),outline=gold)
        draw_numeral(d,NUMERALS[name],warm,shade(accent,.45))
    elif material=='warning':
        # Yellow and black hazard chevrons around service points.
        for y in range(16):
            for x in range(16):
                d.point((x,y),fill=(226,180,44) if ((x+y)//4)%2==0 else (38,36,34))
        d.line((0,0,15,0),fill=(242,214,120));d.line((0,15,15,15),fill=(26,24,22))
    elif material=='label':
        brushed(d,base,seed,.02)
        d.rectangle((2,3,13,12),outline=shade(base,.75))
        for y,w in ((5,9),(7,6),(9,8)):d.line((4,y,3+w,y),fill=shade(base,.55))
        d.point((12,10),fill=accent)
    elif material=='port':
        d.ellipse((2,2,13,13),fill=shade(base,.85),outline=ink)
        d.ellipse((5,5,10,10),fill=(30,34,38))
        for x,y in ((7,2),(13,7),(7,13),(2,7)):d.point((x,y),fill=silver)
        d.point((6,6),fill=hi)
    elif material=='amber':
        d.rectangle((0,0,15,15),fill=shade(base,.8))
        d.ellipse((3,3,12,12),fill=base,outline=shade(base,.6));d.ellipse((5,4,8,7),fill=mix(base,(255,246,214),.6))
    elif material=='spine':
        d.line((3,0,3,15),fill=hi);d.line((11,0,11,15),fill=deep)
        for y in (3,11):d.rectangle((0,y,15,y+2),fill=lo);d.line((0,y,15,y),fill=hi)
        for y in (6,14):rivet(d,7,y,base,warm)
    return im


def icon(name,metal,accent):
    im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im);ink=(43,49,55);light=mix(metal,(249,244,221),.64)
    # Pixel silhouettes follow the three meshes, including the split transfer tanks and UV freight pods.
    d.polygon([(7,0),(8,0),(8,2),(10,5),(10,12),(9,13),(6,13),(5,12),(5,6),(6,3)],fill=ink)
    d.polygon([(7,2),(8,3),(9,5),(9,11),(6,11),(6,6)],fill=metal)
    d.line((7,3,7,5),fill=light);d.rectangle((6,5,9,6),fill=(53,85,100));d.line((6,5,8,5),fill=(124,178,190))
    d.rectangle((6,8,9,8),fill=accent);d.rectangle((6,12,9,13),fill=(76,82,88));d.line((6,14,9,14),fill=(55,60,66))
    if name=='surveyor':
        for x,sgn in ((5,-1),(10,1)):
            d.polygon([(x,8),(x,13),(x+sgn*3,14),(x+sgn*2,11)],fill=ink)
            d.line((x,9,x+sgn*2,12),fill=accent)
        d.point((5,7),fill=SECOND[name]);d.point((7,1),fill=light)
    elif name=='courier':
        for x,sgn in ((4,-1),(11,1)):
            d.polygon([(x,3),(x+sgn,5),(x+sgn,10),(x+sgn*3,13),(x,14),(x-sgn,12),(x-sgn,7)],fill=ink)
            d.line((x,5,x,11),fill=light);d.line((x,8,x,10),fill=accent);d.point((x,12),fill=metal)
    else:
        d.line((6,3,9,3),fill=metal)
        for x,sgn in ((4,-1),(11,1)):
            d.rectangle((min(x,x+sgn),6,max(x,x+sgn),12),fill=ink)
            d.line((x,6,x,10),fill=accent);d.point((x,7),fill=SECOND[name])
            d.polygon([(x,10),(x+sgn*2,9),(x+sgn*3,12),(x+sgn*2,15),(x,14)],fill=ink)
            d.line((x+sgn*2,10,x+sgn*2,13),fill=metal);d.point((x+sgn*2,12),fill=accent)
    return im


def paint(name,rel,src,texture,ref):
    native=texture(ref)
    samples=sorted((p[:3] for p in native.get_flattened_data() if p[3]),key=sum)
    metal=mix(METALS[name],samples[len(samples)*7//10],.11)
    if '/item/' in rel:return icon(name,metal,ACCENTS[name])
    return atlas(name,metal,ACCENTS[name])


def atlas(name,metal,accent):
    im=Image.new('RGBA',(160,160),(59,65,69,255))
    for i,mat in enumerate(AIRFRAMES['MATERIALS']):
        im.paste(tile(name,mat,metal,accent),(16*(i%10),16*(i//10)))
    return im


if __name__=='__main__':
    folder=AIRFRAMES['ASSETS']/'gtibd_core/textures/entity'
    folder.mkdir(parents=True,exist_ok=True)
    for name in SHIPS:
        atlas(name,METALS[name],ACCENTS[name]).save(folder/f'{name}.png')
