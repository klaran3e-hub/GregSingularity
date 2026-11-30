"""Paint the 16x16 materials of the Tier I launch complex (launch frame, console, supports, tower,
service arm, deck and beacons) in addons/gtibd-core/resources/assets/gtibd_core/textures/block/flight.

    python tools/item-art/flight-blocks.py

The OBJ models map whole tiles, so each material keeps its old base colour and only gains structure:
seams, bolts, bevels, rubber ribs, a lens and directional exhaust streaks. eva_chest.png is an
inventory icon and is left as it is.
"""
from pathlib import Path
from PIL import Image,ImageDraw

OUT=Path(__file__).resolve().parents[2]/'addons/gtibd-core/resources/assets/gtibd_core/textures/block/flight'


def noise(x,y,seed):
    h=(x*73856093)^(y*19349663)^(seed*83492791)
    h=(h^(h>>13))*1274126177&0xffffffff
    return ((h>>8)&255)/127.5-1


def shade(c,f):
    return tuple(max(0,min(255,round(v*f))) for v in c)


def mix(a,b,t):
    return tuple(round(x*(1-t)+y*t) for x,y in zip(a,b))


def base(color,seed,amount=.05,stretch=2):
    im=Image.new('RGBA',(16,16));px=im.load()
    for y in range(16):
        for x in range(16):px[x,y]=shade(color,1+amount*noise(x//stretch,y,seed))+(255,)
    return im


def bolt(d,x,y,color):
    d.point((x,y),fill=shade(color,.5));d.point((x-1,y-1),fill=shade(color,1.35));d.point((x,y-1),fill=shade(color,1.1))


def bevel(d,color,top=1.25,bottom=.7):
    d.line((0,0,15,0),fill=shade(color,top));d.line((0,0,0,15),fill=shade(color,top*.95))
    d.line((0,15,15,15),fill=shade(color,bottom));d.line((15,0,15,15),fill=shade(color,bottom*1.05))


def plate(color,seed,seam):
    im=base(color,seed);d=ImageDraw.Draw(im)
    bevel(d,color)
    if seam:
        d.line((1,8,14,8),fill=shade(color,.68));d.line((1,9,14,9),fill=shade(color,1.15))
    for x,y in ((2,3),(13,3),(2,13),(13,13)):bolt(d,x,y,color)
    return im


def iron():
    # Dark structural plate of the frame and tower: two panels with a lap seam.
    return plate((52,60,66),3,True)


def steel():
    # Brushed steel cladding with a recessed inspection panel.
    im=plate((112,122,128),5,False);d=ImageDraw.Draw(im)
    d.rectangle((4,5,11,10),outline=shade((112,122,128),.75));d.line((4,5,11,5),fill=shade((112,122,128),1.2))
    return im


def rim():
    # Machined rim: bright chamfer around a slightly darker face.
    c=(170,174,168);im=base(c,7,.03);d=ImageDraw.Draw(im)
    d.rectangle((0,0,15,15),outline=shade(c,1.18));d.rectangle((1,1,14,14),outline=shade(c,.84))
    d.rectangle((2,2,13,13),outline=shade(c,1.08))
    for x,y in ((3,4),(12,4),(3,13),(12,13)):bolt(d,x,y,c)
    return im


def gasket():
    # Rubber seal: horizontal ribs with a dull sheen.
    c=(30,34,40);im=base(c,9,.06,1);d=ImageDraw.Draw(im)
    for y in range(1,16,3):d.line((0,y,15,y),fill=shade(c,1.6));d.line((0,y+1,15,y+1),fill=shade(c,.7))
    return im


def lamp():
    # Beacon lens: bright core, ring and a glare spot; the model renders it full bright.
    c=(82,196,176);im=Image.new('RGBA',(16,16),shade(c,.7)+(255,));d=ImageDraw.Draw(im)
    d.ellipse((1,1,14,14),fill=shade(c,.85),outline=shade(c,.55))
    d.ellipse((3,3,12,12),fill=c);d.ellipse((5,5,10,10),fill=mix(c,(240,255,250),.45))
    d.point((5,4),fill=(250,255,252));d.point((6,4),fill=(214,246,236));d.point((4,5),fill=(214,246,236))
    return im


def lamp_strip(frames=8):
    # The lens breathes: the core and glare brighten toward white and back. Frame 0 is the base lens.
    import math
    base=lamp();strip=Image.new('RGBA',(16,16*frames))
    for i in range(frames):
        s=(1-math.cos(2*math.pi*i/frames))/2;im=base.copy();px=im.load()
        for y in range(16):
            for x in range(16):
                r,g,b,a=px[x,y]
                if (x-7.5)**2+(y-7.5)**2<=20:px[x,y]=mix((r,g,b),(236,255,248),.42*s)+(a,)
                elif (x-7.5)**2+(y-7.5)**2<=42:px[x,y]=mix((r,g,b),(150,240,214),.25*s)+(a,)
        strip.paste(im,(0,16*i))
    return strip


def flame(core,edge,seed):
    # Exhaust plume: hot along the axis, cooler flickering streaks toward the edges.
    im=Image.new('RGBA',(16,16));px=im.load()
    for y in range(16):
        for x in range(16):
            axis=1-abs(x-7.5)/8
            streak=.5+.5*noise(x,y//3,seed)
            t=max(0,min(1,axis*.8+streak*.35-.1+y/60))
            px[x,y]=mix(edge,core,t)+(255,)
    return im


def safety():
    # Hazard stripes with a worn top edge and dark outline.
    yellow=(214,128,36);black=(34,40,46)
    im=Image.new('RGBA',(16,16));px=im.load()
    for y in range(16):
        for x in range(16):
            c=yellow if ((x+y)//4)%2==0 else black
            px[x,y]=shade(c,1+.05*noise(x,y,11))+(255,)
    d=ImageDraw.Draw(im);d.line((0,0,15,0),fill=(236,182,96));d.line((0,15,15,15),fill=(22,26,30))
    return im


if __name__=='__main__':
    for name,image in {'iron':iron(),'steel':steel(),'rim':rim(),'gasket':gasket(),'lamp':lamp(),'safety':safety(),
                       'flame':flame((150,226,255),(30,140,236),13),'flamehot':flame((246,255,255),(150,220,248),17)}.items():
        image.save(OUT/f'{name}.png')
    # The lamp is animated; the console model marks its faces full bright and code lights the beacons.
    lamp_strip().save(OUT/'lamp.png')
    (OUT/'lamp.png.mcmeta').write_text('{"animation":{"frametime":5,"interpolate":true}}\n',encoding='utf8')
