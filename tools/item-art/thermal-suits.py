"""Generate expedition suit atlases and their 16 px inventory items."""

from pathlib import Path
import json
from random import Random
from PIL import Image, ImageDraw

CORE = Path(__file__).resolve().parents[2] / 'addons/gtibd-core/resources/assets'
ARMOR = CORE / 'gtibd_core/textures/models/armor'
ITEMS = CORE / 'ad_astra/textures/item'
MODELS = CORE / 'ad_astra/models/item'
SLOTS = ('helmet', 'chestplate', 'leggings', 'boots')
PALETTES = {
    'heat': ((192,178,148),(185,100,53),(36,42,45),(57,57,54),(81,50,29),
             (99,105,107),(26,60,61),(133,140,140),(143,104,72),(171,89,54)),
    'cryo': ((198,218,228),(46,117,141),(33,50,60),(56,75,85),(26,62,83),
             (111,147,164),(29,79,97),(143,177,188),(113,158,176),(124,106,95)),
    'pressure': ((157,165,147),(192,149,71),(35,44,43),(67,73,59),(55,75,61),
                 (119,133,125),(48,115,99),(163,176,155),(109,114,87),(154,112,66)),
}


def shade(color, change):
    return tuple(max(0, min(255, channel+change)) for channel in color)


def atlas(name, palette):
    rng = Random(683 if name == 'heat' else 751)
    texture = Image.new('RGBA', (256, 128))
    for material, color in enumerate(palette):
        left, top = (material % 5)*48, (material//5)*36
        tile = Image.new('RGB', (48,36), color)
        dot = tile.load()
        for y in range(36):
            for x in range(48):
                noise = rng.randrange(-8, 9)
                bevel = 12 if y % 8 == 0 else -13 if y % 8 == 7 else (3-y%8)
                if material == 3 or material == 8:
                    bevel *= 2
                if material == 4:
                    reflections = (x - 2*y) % 19
                    bevel = (7-y%7)*3 + (29 if reflections in (1,2) else 8 if reflections in (3,4) else 0)
                    noise //= 3
                if material == 6:
                    bevel = 68 if (x % 9 in (2,3,4) and y%5 in (2,3)) else -14
                if material in (0,5,7,9) and (x % 12 == 0 or y % 16 == 14):
                    bevel -= 18
                dot[x,y] = shade(color, bevel+noise)
        painter = ImageDraw.Draw(tile)
        if material in (0,1,5,7):
            for ox in range(3, 48, 12):
                for oy in range(3,36,9):
                    painter.point((ox,oy),shade(color,-41))
                    painter.point((ox,oy-1),shade(color,33))
        texture.paste(tile,(left,top))
    texture.save(ARMOR / f'{name}.png')


def sprite(name, slot, palette):
    shell, trim, dark, flex, glass, metal, monitor, bolt, padded, copper = palette
    shine, shadow = shade(shell,35), shade(shell,-54)
    black = shade(dark,-20)
    pic = Image.new('RGBA',(16,16))
    draw = ImageDraw.Draw(pic)
    if slot=='helmet':
        draw.polygon([(5,1),(10,1),(13,4),(14,6),(14,11),(12,14),(4,14),(2,11),(2,5)],fill=black)
        draw.polygon([(5,2),(10,2),(12,4),(13,6),(13,10),(11,13),(4,13),(3,10),(3,5)],fill=shell)
        draw.line([(4,5),(6,3),(10,3),(12,5)],fill=shine,width=1)
        draw.rectangle((4,6,12,10),fill=trim)
        draw.rectangle((5,7,11,10),fill=glass)
        draw.line([(6,8),(9,7),(11,7)],fill=shade(glass,62),width=1)
        draw.line([(5,12),(10,12)],fill=dark,width=1)
        draw.point((7,12),fill=shade(monitor,98))
    elif slot=='chestplate':
        draw.polygon([(3,2),(6,2),(6,3),(9,3),(9,2),(12,2),(15,5),(14,9),(12,9),(12,14),(3,14),(3,9),(1,9),(0,5)],fill=black)
        draw.polygon([(3,3),(5,3),(7,5),(9,5),(10,3),(12,3),(14,5),(13,8),(11,8),(11,13),(4,13),(4,8),(2,8),(1,5)],fill=shell)
        draw.rectangle((4,6,11,10),fill=shadow)
        draw.rectangle((6,6,9,8),fill=dark)
        draw.line([(6,7),(8,7)],fill=shade(monitor,84),width=1)
        draw.rectangle((4,11,11,12),fill=trim)
        draw.line([(2,5),(4,4),(5,4)],fill=shine,width=1)
        draw.line([(10,4),(11,4),(13,5)],fill=shine,width=1)
    elif slot=='leggings':
        draw.polygon([(3,2),(12,2),(13,5),(13,13),(9,14),(8,13),(8,8),(7,8),(7,13),(6,14),(2,13),(2,5)],fill=black)
        draw.rectangle((3,3,12,5),fill=trim)
        draw.rectangle((4,5,6,12),fill=shell)
        draw.rectangle((9,5,11,12),fill=shell)
        draw.line([(3,9),(6,9)],fill=dark,width=1)
        draw.line([(9,9),(12,9)],fill=dark,width=1)
        draw.rectangle((7,3,8,4),fill=metal)
        draw.point((4,6),fill=shine)
        draw.point((9,6),fill=shine)
    else:
        for x in (1,8):
            draw.polygon([(x+1,4),(x+5,4),(x+5,9),(x+6,11),(x+6,13),(x,13),(x,8)],fill=black)
            draw.rectangle((x+1,5,x+4,10),fill=shell)
            draw.line([(x+1,6),(x+4,6)],fill=trim,width=1)
            draw.rectangle((x+1,10,x+5,11),fill=metal)
            draw.line([(x+1,12),(x+5,12)],fill=flex,width=1)
            draw.point((x+1,5),fill=shine)
    id = f'gregsingularity_{name}_{slot}'
    pic.save(ITEMS / f'{id}.png')
    model = {'parent':'minecraft:item/generated','textures':{'layer0':f'ad_astra:item/{id}'}}
    (MODELS/f'{id}.json').write_text(json.dumps(model,indent=2)+'\n',encoding='utf-8')


if __name__ == '__main__':
    for folder in (ARMOR,ITEMS,MODELS):
        folder.mkdir(parents=True,exist_ok=True)
    Image.new('RGBA',(16,16)).save(ARMOR/'thermal_clear.png')
    for name, colors in PALETTES.items():
        atlas(name, colors)
        for piece in SLOTS:
            sprite(name, piece, colors)
