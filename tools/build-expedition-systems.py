"""Bake the playable expedition worlds, map sprites and their original terrain textures."""
from dataclasses import dataclass
from math import atan2, cos, floor, pi, sin, sqrt
from pathlib import Path
from random import Random
import json

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
KUBE = ROOT / 'pack/overrides/kubejs'
CORE = ROOT / 'addons/gtibd-core'
ASTRA = KUBE / 'assets/ad_astra'
FLIGHT = CORE / 'resources/assets/gregsingularity_flight'
DATA = KUBE / 'data/zero_shift'


@dataclass(frozen=True)
class World:
    id: str
    titles: tuple
    system: str
    tier: int
    gravity: float
    temperature: int
    oxygen: bool
    solar: int
    climate: str
    height: tuple
    orbit: float
    size: float
    phase: float
    colors: tuple
    stones: tuple


WORLDS = (
    World('asteroid_belt', ('Asteroid Belt', 'Пояс астероидов'), 'solar_system', 2, .38, -32, False, 7,
          'belt', (48, 124, -4), .535, .054, 3.04, ((127, 111, 89), (85, 86, 92), (53, 57, 68)),
          (('breccia', 'Breccia', 'брекчия'), ('dust', 'Regolith', 'реголит'), ('nickelstone', 'Nickelstone', 'никелевый камень'))),
    World('therma', ('Therma', 'Терма'), 'tau_ceti', 4, 8.1, 315, False, 10,
          'heat', (28, 150, -7), .32, .124, -.78, ((87, 54, 43), (52, 35, 33), (165, 68, 36)),
          (('basalt', 'Basalt', 'базальт'), ('scoria', 'Scoria', 'вулканический шлак'), ('fused_crust', 'Fused Crust', 'оплавленная кора'))),
    World('pelagia', ('Pelagia', 'Пелагия'), 'tau_ceti', 4, 7.2, 17, True, 7,
          'mild', (39, 92, -7), .61, .156, 2.28, ((45, 117, 140), (109, 146, 148), (97, 130, 96)),
          (('shale', 'Shale', 'сланец'), ('tidal_silt', 'Tidal Silt', 'приливный ил'), ('chalk', 'Chalk', 'мел'))),
    World('nycta', ('Nycta', 'Никта'), 'tau_ceti', 4, 3.4, -136, False, 2,
          'cryo', (29, 102, -6), .91, .133, 4.76, ((57, 72, 111), (45, 48, 80), (124, 144, 177)),
          (('cryolith', 'Cryolith', 'криолит'), ('black_frost', 'Black Frost', 'чёрная изморозь'), ('frozen_breccia', 'Frozen Breccia', 'мёрзлая брекчия'))),
    World('seraph', ('Seraph', 'Сераф'), 'epsilon_eridani', 5, 6.5, 128, False, 9,
          'heat', (43, 119, -7), .33, .113, .12, ((157, 117, 70), (205, 168, 101), (96, 70, 56)),
          (('sandstone', 'Sandstone', 'песчаник'), ('silt', 'Silicate Silt', 'силикатный ил'), ('vitreous_crust', 'Vitreous Crust', 'стекловатая кора'))),
    World('borea', ('Borea', 'Борея'), 'epsilon_eridani', 5, 4.7, -165, False, 3,
          'cryo', (22, 136, -6), .62, .149, 3.5, ((78, 125, 158), (173, 201, 208), (101, 160, 177)),
          (('schist', 'Schist', 'кристаллический сланец'), ('firn', 'Firn', 'фирн'), ('glacier', 'Glacier Ice', 'ледниковый лёд'))),
    World('atlas', ('Atlas', 'Атлас'), 'epsilon_eridani', 5, 15.6, 36, True, 4,
          'pressure', (25, 150, -6), .92, .18, 5.36, ((119, 106, 73), (161, 144, 99), (100, 111, 89)),
          (('mudstone', 'Mudstone', 'аргиллит'), ('loess', 'Loess', 'лёсс'), ('ironstone', 'Ironstone', 'железистый камень'))),
)

STARS = {'tau_ceti': ((252, 222, 164), (255, 235, 201), (232, 149, 69)),
         'epsilon_eridani': ((255, 172, 94), (255, 214, 137), (211, 110, 48))}


def get(path):
    return json.loads(path.read_text(encoding='utf-8'))


def put(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def namespaced(world):
    return 'zero_shift:' + world.id


def surface_id(world, stone):
    return f'ad_astra:gregsingularity_{world.id}_{stone[0]}'


def field(kind, **settings):
    return {'type': 'minecraft:' + kind, **settings}


def gradient(low, high, a, b):
    return field('y_clamped_gradient', from_y=low, to_y=high, from_value=a, to_value=b)


def combine(kind, a, b):
    return field(kind, argument1=a, argument2=b)


def atmosphere(world, orbit):
    dimension = namespaced(world)
    info = {'dimension': dimension + ('_orbit' if orbit else ''), 'gravity': 0 if orbit else world.gravity,
            'oxygen': world.oxygen and not orbit, 'solar_power': world.solar * (2 if orbit else 1),
            'solar_system': ('ad_astra:' if world.system == 'solar_system' else 'zero_shift:') + world.system,
            'temperature': -270 if orbit else world.temperature, 'tier': world.tier}
    if not orbit:
        info['orbit'] = dimension + '_orbit'
    return info


def terrain(world, base, covering, veins):
    name = world.id
    ns = namespaced(world)
    belt = world.climate == 'belt'
    low, high, octave = world.height
    grain = field('noise', noise=ns + '_crust', xz_scale=.55 if name == 'seraph' else .85,
                  y_scale=.7 if belt else 0)
    large = field('noise', noise=ns + '_relief', xz_scale=.68, y_scale=.82 if belt else 0)
    relief = combine('add', large, combine('mul', .62 if name in ('therma', 'borea', 'atlas') else .29, grain))
    if belt:
        envelope = combine('min', gradient(50, 87, -1.4, .9), gradient(87, 126, .9, -1.4))
        density = combine('min', combine('add', envelope, relief),
                          combine('add', field('end_islands'), combine('mul', .85, relief)))
    else:
        density = combine('add', gradient(low, high, 1.65, -1.65),
                          field('cache_2d', argument=relief))
    put(DATA / f'worldgen/density_function/{name}_relief.json', density)
    put(DATA / f'worldgen/noise/{name}_relief.json', {'firstOctave': octave, 'amplitudes': [1, .58, .28]})
    put(DATA / f'worldgen/noise/{name}_crust.json', {'firstOctave': -4, 'amplitudes': [1, .36]})

    template = get(DATA / 'worldgen/noise_settings/ceres.json')
    template['default_block']['Name'] = base
    template['sea_level'] = 60 if name == 'pelagia' else -63
    if name == 'pelagia':
        template['default_fluid']['Name'] = 'minecraft:water'
    density_id = ns + '_relief'
    template['noise_router']['initial_density_without_jaggedness'] = density_id
    template['noise_router']['final_density']['argument'] = density_id
    rules = template['surface_rule']['sequence']
    if belt:
        rules.pop(0)
    else:
        rules[0]['if_true']['random_name'] = ns + '_floor'
    crust = rules[-1]['then_run']['sequence']
    for i, rule in enumerate(crust[:2]):
        rule['if_true']['noise'] = ns + '_crust'
        rule['then_run']['result_state']['Name'] = covering[i]
    crust[-1]['result_state']['Name'] = covering[0]
    put(DATA / f'worldgen/noise_settings/{name}.json', template)

    biome = get(DATA / 'worldgen/biome/ceres_salt_basins.json')
    sky = sum(c << shift for c, shift in zip(world.colors[0], (16, 8, 0)))
    biome['effects'].update(sky_color=sky, fog_color=sky)
    biome['temperature'] = .8 if world.climate in ('mild', 'pressure', 'heat') else -.4
    biome['features'][6] = veins
    put(DATA / f'worldgen/biome/{name}.json', biome)


def ore(world, rock, material, size, count):
    key = f'{world.id}_{material}'
    configured = get(DATA / 'worldgen/configured_feature/ceres_salt_lens.json')
    configured['config']['size'] = size
    configured['config']['targets'][0] = {'target': {'predicate_type': 'minecraft:block_match', 'block': rock},
                                          'state': {'Name': 'gtceu:' + material + '_ore'}}
    placed = get(DATA / 'worldgen/placed_feature/ceres_salt_lens.json')
    placed['feature'] = 'zero_shift:' + key
    placed['placement'][0]['count'] = count
    limits = placed['placement'][2]['height']
    limits['min_inclusive']['absolute'] = 60
    limits['max_inclusive']['absolute'] = 102
    put(DATA / f'worldgen/configured_feature/{key}.json', configured)
    put(DATA / f'worldgen/placed_feature/{key}.json', placed)
    return 'zero_shift:' + key


def body_art(name, colors, climate):
    target = FLIGHT / f'textures/gui/solar/{name}.png'
    target.parent.mkdir(parents=True, exist_ok=True)
    image = Image.new('RGBA', (512, 64))
    seed = sum(ord(char) * (i + 1) for i, char in enumerate(name))
    rng = Random(seed)
    offsets = [rng.random() * 5 for _ in range(6)]
    rock = climate == 'belt'
    for frame in range(8):
        for y in range(64):
            v = (y - 31.5) / (25 if rock else 28.4)
            for x in range(64):
                u = (x - 31.5) / (31 if rock else 28.4)
                radial = u*u + v*v
                if rock:
                    radial *= 1 + .14*sin(7*atan2(v, u) + .5)*cos(5*atan2(u, v))
                if radial >= 1:
                    continue
                w = sqrt(1 - radial)
                lon = atan2(u, w) - frame * pi / 4
                geography = sin(4*lon + 7*v + offsets[0])*.49 + cos(2*lon-10*v+offsets[1])*.31
                geology = sin(17*lon+13*v+offsets[2])*cos(22*v+6*lon+offsets[3])
                ridge = abs(sin(7*lon + 6*v + geography*2))
                palette = 2 if geography > .40 or (climate == 'heat' and ridge < .12) else int(geography < -.24)
                if climate == 'cryo' and abs(v) > .66 + .05*geology:
                    palette = 2
                base = colors[palette]
                sun = climate == 'star'
                lit = (.95 + .18*geography) if sun else (.31 + .70 * max(0, w*.69-u*.50-v*.29))
                if climate in ('mild', 'pressure', 'cryo'):
                    atmospheric = (1-w)**3 * (.55 + abs(v)*.26) * 24
                else:
                    atmospheric = 0
                tone = (geography*.6 + geology*.4) * (19 if sun else 24)
                pixel = tuple(max(0, min(255, int(c*lit + tone + atmospheric))) for c in base)
                image.putpixel((frame*64+x, y), (*pixel, int(255*min(1,(1-radial)*24))))
    image.save(target)
    # The planet renderer reads the single globe rather than the animated navigation strip.
    sky = ASTRA.parent / 'zero_shift' / f'textures/environment/expeditions/{name}.png'
    sky.parent.mkdir(parents=True, exist_ok=True)
    image.crop((0, 0, 64, 64)).save(sky)


def terrain_art(world, stone, shade, variant):
    target = ASTRA / f'textures/block/gregsingularity_{world.id}_{stone[0]}.png'
    target.parent.mkdir(parents=True, exist_ok=True)
    image = Image.new('RGB', (16, 16))
    rng = Random(world.id + stone[0])
    clusters = [[rng.randrange(-19, 16) for _ in range(5)] for _ in range(5)]
    for y in range(16):
        for x in range(16):
            xx, yy = (x + y//5) % 16, (y + x//6) % 16
            tone = clusters[yy//4][xx//4] + rng.randrange(-8, 9)
            if variant == 2 and (x + y//2) % 8 <= 1:
                tone += 21
            if world.id in ('pelagia', 'atlas') and (y + x//5) % 6 == 2:
                tone -= 19
            image.putpixel((x, y), tuple(max(0, min(255, c + tone)) for c in shade))
    image.save(target)


def build():
    translations = (get(ASTRA / 'lang/en_us.json'), get(ASTRA / 'lang/ru_ru.json'))
    flight_lang = (get(FLIGHT / 'lang/en_us.json'), get(FLIGHT / 'lang/ru_ru.json'))
    bootprints_path = CORE / 'resources/data/gtibd_core/tags/blocks/boot_print_surfaces.json'
    prints = get(bootprints_path)
    blocks = []
    for world in WORLDS:
        ns = namespaced(world)
        rock, *surface = [surface_id(world, stone) for stone in world.stones]
        veins = [ore(world, rock, material, size, count) for material, size, count in
                 (('chalcopyrite', 14, 4), ('magnetite', 13, 4), ('cassiterite_sand', 11, 3),
                  ('sphalerite', 9, 3), ('quartzite', 11, 3))] if world.climate == 'belt' else []
        terrain(world, rock, surface, veins)
        body_art(world.id, world.colors, world.climate)
        for orbit in (False, True):
            variant = world.id + ('_orbit' if orbit else '')
            planet = atmosphere(world, orbit)
            put(DATA / f'planets/{variant}.json', planet)
            base = 'ceres_orbit' if orbit else 'ceres'
            dim = get(DATA / f'dimension/{base}.json')
            dim['type'] = planet['dimension']
            if not orbit:
                dim['generator']['settings'] = ns
                dim['generator']['biome_source']['biome'] = ns
            put(DATA / f'dimension/{variant}.json', dim)
            dimension_type = get(DATA / f'dimension_type/{base}.json')
            dimension_type['effects'] = planet['dimension']
            if not orbit:
                dimension_type['ambient_light'] = .055 if world.id == 'nycta' else .12
            put(DATA / f'dimension_type/{variant}.json', dimension_type)
            renderer = get(KUBE / f'assets/zero_shift/planet_renderers/{base}.json')
            renderer['dimension'] = planet['dimension']
            if world.system != 'solar_system':
                renderer['sky_renderables'][0]['texture'] = f'zero_shift:textures/environment/expeditions/{world.system}.png'
            if orbit:
                renderer['sky_renderables'][1]['texture'] = f'zero_shift:textures/environment/expeditions/{world.id}.png'
            put(KUBE / f'assets/zero_shift/planet_renderers/{variant}.json', renderer)
        for index, stone in enumerate(world.stones):
            block = surface_id(world, stone)
            blocks.append(block)
            terrain_art(world, stone, world.colors[index], index)
            prints['values'].append(block)
            path = block.split(':')[1]
            translations[0]['block.ad_astra.' + path] = world.titles[0] + ' ' + stone[1]
            translations[1]['block.ad_astra.' + path] = stone[2].capitalize() + ' (' + world.titles[1] + ')'
        for index, lang in enumerate(flight_lang):
            for prefix in ('dimension', 'planet'):
                lang[f'{prefix}.zero_shift.{world.id}'] = world.titles[index]
                lang[f'{prefix}.zero_shift.{world.id}_orbit'] = (
                    world.titles[index] + ' orbit' if not index else 'Орбита (' + world.titles[index] + ')')
            lang['gui.gregsingularity.navigation.body.' + world.id] = world.titles[index]
    prints['values'] = list(dict.fromkeys(prints['values']))
    put(bootprints_path, prints)

    system_names = {'tau_ceti': ('Tau Ceti', 'Тау Кита'), 'epsilon_eridani': ('Epsilon Eridani', 'Эпсилон Эридана')}
    for star, colors in STARS.items():
        body_art(star, colors, 'star')
        for index, lang in enumerate(flight_lang):
            lang['solar_system.zero_shift.' + star] = system_names[star][index]
            short_name = ('ε Eridani', 'ε Эридана')[index] if star == 'epsilon_eridani' else system_names[star][index]
            lang['gui.gregsingularity.navigation.' + star] = short_name
            lang['gui.gregsingularity.navigation.body.' + star] = system_names[star][index]
    for index, locale in enumerate(('en_us', 'ru_ru')):
        put(ASTRA / f'lang/{locale}.json', translations[index])
        put(FLIGHT / f'lang/{locale}.json', flight_lang[index])
    (KUBE / 'startup_scripts/stellar_terrain.js').write_text(
        "// Generated by tools/build-expedition-systems.py\nStartupEvents.registry('block', event => {\n"
        + '  for (const id of ' + json.dumps(blocks, indent=2) + ') {\n'
        + "    event.create(id).stoneSoundType().hardness(2.4).resistance(4.2).requiresTool(true)\n"
          "      .textureAll(id.replace(':', ':block/')).tagBlock('minecraft:mineable/pickaxe')\n"
          "  }\n})\n", encoding='utf-8')
    put(DATA / 'tags/worldgen/biome/minable_asteroid_fields.json',
        {'replace': False, 'values': ['ad_astra:orbit', 'zero_shift:asteroid_belt']})
    rows = ',\n'.join(f'        new Entry("{w.id}", "{w.system}", {w.orbit}, {w.size}, {w.phase}, "{w.climate}")'
                      for w in WORLDS)
    (CORE / 'ExpeditionCatalog.java').write_text(
        'package gtibd.addon;\n\nimport java.util.List;\n\n'
        '// Generated by tools/build-expedition-systems.py.\nfinal class ExpeditionCatalog {\n'
        '    record Entry(String name, String system, double radius, double size, double phase, String climate) {}\n'
        '    static final List<Entry> WORLDS = List.of(\n' + rows + ');\n'
        '    private ExpeditionCatalog() {}\n}\n', encoding='utf-8')


if __name__ == '__main__':
    build()
