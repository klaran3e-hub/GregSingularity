"""Render a before/after sheet for changed textures.

    python tools/item-art/preview-before-after.py <sheet name> <png path> [<png path> ...]

"Before" is the file at git HEAD (or the ref in BEFORE_REF), "after" is the working tree file.
Sheets go to dist/previews/<sheet name>.png with nearest-neighbour scaling so pixels stay crisp.
"""
import os,subprocess,sys
from io import BytesIO
from pathlib import Path
from PIL import Image,ImageDraw

ROOT=Path(__file__).resolve().parents[2]
REF=os.environ.get('BEFORE_REF','HEAD')
BG=(32,36,40);PANEL=(48,54,60);TEXT=(226,224,214);DIM=(150,156,160)


def load_before(rel):
    try:
        data=subprocess.run(['git','show',f'{REF}:{rel}'],cwd=ROOT,capture_output=True,check=True).stdout
        return Image.open(BytesIO(data)).convert('RGBA')
    except subprocess.CalledProcessError:
        return None


def scaled(im,box):
    if im is None:return None
    w,h=im.size
    if h>w*2:im=im.crop((0,0,w,w))  # animated strips: first frame
    crop=os.environ.get('CROP')
    if crop:im=im.crop(tuple(int(v) for v in crop.split(',')))
    k=max(1,min(box//im.width,box//im.height))
    return im.resize((im.width*k,im.height*k),Image.NEAREST)


def checker(size):
    im=Image.new('RGBA',size,(70,74,78,255));d=ImageDraw.Draw(im)
    for y in range(0,size[1],8):
        for x in range(0,size[0],8):
            if (x//8+y//8)%2:d.rectangle((x,y,x+7,y+7),fill=(84,88,92,255))
    return im


def main():
    name,paths=sys.argv[1],sys.argv[2:]
    box=int(os.environ.get('BOX',320 if any(Image.open(ROOT/p).width>32 for p in paths) else 192))
    rows=[]
    for rel in paths:
        before=scaled(load_before(rel),box);after=scaled(Image.open(ROOT/rel).convert('RGBA'),box)
        rows.append((rel,before,after,max(im.height for im in (before,after) if im is not None)))
    width=max(max((im.width for im in r[1:3] if im is not None),default=box) for r in rows)+16
    sheet=Image.new('RGBA',(2*width+48,sum(r[3]+48 for r in rows)+40),BG);d=ImageDraw.Draw(sheet)
    d.text((20,12),f'{name}: before ({REF}) / after',fill=TEXT)
    y=34
    for rel,before,after,height in rows:
        d.text((20,y),rel.split('/textures/')[-1],fill=DIM)
        for i,im in enumerate((before,after)):
            x=20+i*(width+8);top=y+16
            d.rectangle((x,top,x+width,top+height+16),fill=PANEL)
            if im is None:d.text((x+10,top+10),'new file',fill=DIM);continue
            back=checker(im.size);back.alpha_composite(im)
            sheet.paste(back,(x+(width-im.width)//2,top+8))
        y+=height+48
    out=ROOT/'dist/previews'/f'{name}.png';out.parent.mkdir(parents=True,exist_ok=True)
    sheet.convert('RGB').save(out);print(out)


if __name__=='__main__':
    main()
