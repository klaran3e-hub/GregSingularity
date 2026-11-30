"""Give recoloured KubeJS item sprites details that tell siblings apart.

Most material items are GregTech layers recoloured by gregtech-atlas.py, so whole families share one silhouette.
This pass paints small, deterministic details on top: stamps and seals on paperwork, mesh and frames on filters,
caps and label bands on sample ampoules, end profiles on billets, grain shapes on dusts, and extra shading on the
flattest sprites. Every result stays a static 16x16 RGBA sprite.

    python -I tools/item-art/item-variety.py            # repaint from the stored bases
    python -I tools/item-art/item-variety.py --rebase   # re-capture bases after gregtech-atlas.py has run

Bases live in tools/item-art/variety-bases.zip so a second run gives byte-identical output.
"""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import hashlib
import runpy
import sys
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ITEMS = ROOT/'pack/overrides/kubejs/assets/kubejs/textures/item'
BASES = HERE/'variety-bases.zip'
TIERS = {k:tuple(int(v[i:i+2],16) for i in (0,2,4)) for k,v in runpy.run_path(str(HERE/'gt-texture-forms.py'))['TIERS'].items()}
TIER_ORDER = ['lv','mv','hv','ev','iv','luv','zpm','uv','post','final']

INK = (35,35,35)
ACCENT = {
 'end':(132,92,172),'nether':(176,62,50),'surface':(72,138,84),'overworld':(72,138,84),'pressure':(58,104,168),
 'black_start':(214,170,40),'outage':(176,62,50),'repeat_load':(206,124,44),'shift':(58,90,140),'concurrent':(74,128,150),
 'load_acceptance':(70,140,80),'reserve_bleed':(150,88,160),'supply_sync':(40,140,150),'ignition':(222,108,40),
 'certificate':(198,148,40),'license':(58,104,168),'waybill':(138,92,52),'receipt':(138,92,52),'manifest':(40,140,150),
 'post_uv':(70,150,160),'reclaim':(90,150,110),'zpm':(92,150,96),'distribution':(58,104,168),'seal':(176,62,50),
}
# 5x5 stamps: a = accent, l = light accent, d = ink.
GLYPH = {
 'gauge':['.aaa.','a..da','a.d.a','a...a','.aaa.'],
 'bolt':['..aa.','.aa..','aaaa.','..aa.','.a...'],
 'cross':['a...a','.a.a.','..a..','.a.a.','a...a'],
 'cycle':['.aaa.','a...a','a...a','a..aa','.aa.a'],
 'clock':['.aaa.','a.d.a','a.dda','a...a','.aaa.'],
 'parallel':['aaaaa','.....','aaaaa','.....','aaaaa'],
 'check':['....a','...a.','a.a..','.a...','.....'],
 'drop':['..a..','..a..','.aaa.','aalaa','.aaa.'],
 'wave':['.....','.a...','a.a.a','...a.','.....'],
 'chart':['....a','..a.a','a.a.a','a.a.a','ddddd'],
 'flame':['..a..','.aa..','.ala.','alla.','.aaa.'],
 'diamond':['..a..','.ala.','alala','.ala.','..a..'],
 'star':['a.a.a','.aaa.','aalaa','.aaa.','a.a.a'],
 'rosette':['.aaa.','aalaa','.aaa.','.a.a.','a...a'],
 'square':['aaaaa','a...a','a.l.a','a...a','aaaaa'],
 'arrow':['..a..','...a.','aaaaa','...a.','..a..'],
 'wax':['.aa..','aaaa.','alaaa','aaaa.','.a.a.'],
 'track':['a...a','ddddd','a...a','ddddd','a...a'],
 'list':['a.ddd','.....','a.ddd','.....','a.ddd'],
 'tick':['.....','....a','...a.','a.a..','.a...'],
}


def h(name, salt=''):
    return int(hashlib.md5((salt+name).encode()).hexdigest(), 16)


def lum(c):
    return .299*c[0]+.587*c[1]+.114*c[2]


def mix(a, b, t):
    return tuple(round(x+(y-x)*t) for x, y in zip(a[:3], b[:3]))


def shades(img):
    px = img.load()
    cols = sorted({px[x, y][:3] for y in range(16) for x in range(16) if px[x, y][3]}, key=lum)
    return cols


class Sprite:
    def __init__(self, base):
        self.base = base
        self.img = base.copy()
        self.px = self.img.load()
        self.bp = base.load()
        self.pal = shades(base)

    def solid(self, x, y):
        return 0 <= x < 16 and 0 <= y < 16 and self.bp[x, y][3] > 0

    def put(self, x, y, c, inside=True):
        if 0 <= x < 16 and 0 <= y < 16 and (not inside or self.solid(x, y)):
            self.px[x, y] = tuple(c[:3])+(255,)

    def clear(self, x, y):
        self.px[x, y] = (0, 0, 0, 0)

    def get(self, x, y):
        return self.px[x, y][:3]

    def q(self, t):
        return self.pal[min(len(self.pal)-1, max(0, round(t*(len(self.pal)-1))))]

    def glyph(self, x0, y0, name, a, l=None, d=INK, inside=True):
        l = l or mix(a, (255, 255, 255), .45)
        for y, row in enumerate(GLYPH[name]):
            for x, ch in enumerate(row):
                if ch != '.':
                    self.put(x0+x, y0+y, {'a':a, 'l':l, 'd':d}[ch], inside)

    def spots(self, cands, n, name, salt):
        cands = [c for c in cands if self.solid(*c)]
        r = h(name, salt)
        out = []
        while cands and len(out) < n:
            out.append(cands.pop(r % len(cands)))
            r //= 7
        return out


def accent_for(name, default=(58,104,168)):
    for key in sorted(ACCENT, key=len, reverse=True):
        if key in name:
            return ACCENT[key]
    return default


def tier_of(name):
    for t in sorted(TIER_ORDER, key=len, reverse=True):
        if name.startswith(t+'_'):
            return t
    return None


def deep(c, f=.55):
    return mix(c, INK, 1-f)


# Paperwork ---------------------------------------------------------------------------------------------------------
PAPER = ('distribution_distribution_license distribution_end_pressure_record distribution_nether_pressure_record '
 'distribution_network_certificate distribution_surface_pressure_record end_transit_permit ev_commissioning_report '
 'final_black_start_record final_commissioning_report final_concurrent_record final_end_dispatch final_nether_dispatch '
 'final_outage_record final_overworld_dispatch final_repeat_load_record final_shift_record hv_commissioning_report '
 'iv_commissioning_report luv_commissioning_report luv_ignition_report nether_transit_seal post_uv_load_acceptance_record '
 'post_uv_operations_certificate post_uv_operations_permit post_uv_reserve_bleed_record post_uv_supply_sync_record '
 'rail_delivery_receipt rail_waybill reclaim_reclamation_certificate uv_commissioning_report uv_freight_manifest '
 'zpm_commissioning_report zpm_freight_certificate').split()


def paper_glyph(name):
    table = [('pressure','gauge'),('black_start','bolt'),('outage','cross'),('repeat_load','cycle'),('shift','clock'),
     ('concurrent','parallel'),('load_acceptance','check'),('reserve_bleed','drop'),('supply_sync','wave'),
     ('ignition','flame'),('end_transit_permit','diamond'),('operations_permit','star'),('certificate','rosette'),
     ('license','square'),('dispatch','arrow'),('transit_seal','wax'),('waybill','track'),('manifest','list'),
     ('receipt','tick'),('report','chart')]
    for key, g in table:
        if key in name:
            return g
    return 'square'


def paper(s, name):
    p = s.bp
    sheet, light, edge, mid = p[6, 4][:3], p[4, 4][:3], p[11, 4][:3], p[4, 13][:3]
    ink = deep(p[7, 5][:3], .8)
    for y in range(3, 13):
        for x in range(5, 11):
            s.put(x, y, sheet)
    a = accent_for(name)
    t = tier_of(name)
    if 'report' in name and t in TIERS:
        a = deep(TIERS[t], .78)
    # Header band in the kind colour, with a darker lower lip.
    for x in range(4, 11):
        s.put(x, 2, a)
    s.put(4, 3, light)
    # Text lines: their lengths are per item so no two sheets read the same.
    r = h(name, 'lines')
    for row in (4, 6):
        n = 3+(r % 4); r //= 4
        for x in range(5, 5+n):
            s.put(x, row, ink)
    g = paper_glyph(name)
    s.glyph(6, 8, g, a, d=ink)
    if g == 'chart' and t in TIER_ORDER:
        # Tier pips down the left margin.
        for i in range(min(4, TIER_ORDER.index(t)-1)):
            s.put(5, 11-i*2 if i < 2 else 9-(i-2)*2, mix(a, (255,255,255), .3))
    if 'receipt' in name:
        for x in range(4, 13, 2):
            s.clear(x, 14)
    if 'seal' in name or 'permit' in name or 'certificate' in name:
        # Ribbon tail hanging off the bottom edge.
        s.put(10, 14, a, inside=False)
        s.put(10, 15, deep(a), inside=False)
    if 'dispatch' in name or 'manifest' in name or 'waybill' in name:
        # Folded corner.
        s.put(11, 2, mid)
        s.put(11, 3, edge)


# Filters -----------------------------------------------------------------------------------------------------------
FILTERS = 'cleanroom_filter_pack end_sampling_filter ev_filter_pleat iv_leach_filter luv_cryo_cartridge mv_coalescer mv_saturated_coalescer reclaim_membrane_cartridge spent_end_filter titan_spent_wick titan_wick uv_field_cassette uv_quench_cassette'.split()


def filters(s, name):
    p = s.bp
    lo, hi = p[5, 5][:3], p[5, 4][:3]
    frame_l, frame_d = p[3, 3][:3], p[3, 11][:3]
    t = tier_of(name)
    if t in TIERS:
        frame_l = mix(TIERS[t], (255,255,255), .25)
        frame_d = deep(TIERS[t], .7)
    for x in range(3, 13):
        s.put(x, 3, frame_l)
        s.put(x, 11, frame_d)
    for y in range(3, 12):
        s.put(3, y, frame_l)
        s.put(12, y, frame_d)
    for y in range(4, 11):
        for x in range(4, 12):
            u, v = x-4, y-4
            if 'coalescer' in name:
                on = (u+v) % 3 == 0
            elif 'pleat' in name:
                on = u % 2 == 0
            elif 'leach' in name:
                on = u % 2 == 1 and v % 2 == 1
            elif 'cartridge' in name:
                on = v in (1, 3, 5)
            elif 'cassette' in name:
                on = v % 3 == 1 and 0 < u < 7
            elif 'wick' in name:
                on = (u+v) % 4 in (0, 1) if v % 2 else (u-v) % 4 in (0, 1)
            elif 'pack' in name:
                on = u % 4 == 0 or v % 3 == 0
            else:
                on = (u % 3 == 0) ^ (v % 3 == 0)
            s.put(x, y, hi if on else lo)
    if 'cartridge' in name or 'cassette' in name:
        for y in range(4, 11):
            s.put(4, y, frame_l)
            s.put(11, y, frame_d)
    # Corner bolts in the frame colour, one notch per voltage tier.
    for x, y in ((3, 3), (12, 3), (3, 11), (12, 11)):
        s.put(x, y, INK)
    if t in TIER_ORDER:
        for i in range(min(6, TIER_ORDER.index(t)+1)):
            s.put(5+i, 12, frame_l)
    if 'spent' in name or 'saturated' in name:
        stain = deep(lo, .5)
        for x, y in s.spots([(5,5),(6,8),(8,6),(9,9),(10,5),(7,10),(5,9),(10,8)], 4, name, 'stain'):
            s.put(x, y, stain)
            s.put(x+1, y, stain)
    if 'cryo' in name:
        for x, y in ((6, 6), (9, 8)):
            s.put(x, y, (220, 245, 255))
    if 'end_' in name:
        s.put(7, 7, (132, 92, 172)); s.put(8, 7, (132, 92, 172))


# Sample ampoules ---------------------------------------------------------------------------------------------------
AMPOULES = 'diesel_sample heavy_fuel_sample light_fuel_sample naphtha_sample refinery_gas_sample sample_ampoule washed_oil_sample iv_photoresist_ampoule distribution_sealed_cell'.split()


def ampoule(s, name):
    p = s.bp
    liquid_l, liquid_d = p[7, 7][:3], p[7, 9][:3]
    glass, glass_d = p[6, 5][:3], p[8, 5][:3]
    caps = {
     'diesel':((190,60,44),'flat'),'heavy_fuel':((48,44,40),'crimp'),'light_fuel':((226,196,83),'flat'),
     'naphtha':((70,140,80),'dome'),'refinery_gas':((58,104,168),'valve'),'sample_ampoule':((209,213,213),'tip'),
     'washed_oil':((119,202,220),'cork'),'photoresist':((206,124,44),'dome'),'sealed_cell':((150,88,160),'crimp')}
    cap, shape = next(v for k, v in caps.items() if k in name)
    capd = deep(cap, .65)
    for y in range(1, 4):
        for x in range(6, 10):
            s.clear(x, y)
    if shape == 'flat':
        for x in range(6, 10):
            s.put(x, 2, cap, False); s.put(x, 3, capd, False)
        s.put(6, 2, mix(cap, (255,255,255), .4), False)
    elif shape == 'crimp':
        for x in range(6, 10):
            s.put(x, 3, cap, False)
        for x in (6, 8):
            s.put(x, 2, cap, False)
        for x in (7, 9):
            s.put(x, 2, capd, False)
    elif shape == 'dome':
        s.put(7, 1, cap, False); s.put(8, 1, capd, False)
        for x in range(6, 10):
            s.put(x, 2, cap if x < 8 else capd, False); s.put(x, 3, capd, False)
    elif shape == 'valve':
        for x in range(6, 10):
            s.put(x, 3, capd, False)
        s.put(7, 2, cap, False); s.put(8, 2, cap, False)
        for x in range(5, 11):
            s.put(x, 1, cap if x % 2 else capd, False)
    elif shape == 'tip':
        s.put(7, 1, glass, False); s.put(7, 2, glass, False); s.put(8, 2, glass_d, False)
        for x in range(6, 10):
            s.put(x, 3, INK, False)
    elif shape == 'cork':
        for y in (1, 2, 3):
            for x in (7, 8):
                s.put(x, y, (166,120,78) if (x+y) % 2 else (128,88,56), False)
        s.put(6, 3, INK, False); s.put(9, 3, INK, False)
    # Fill level and label band.
    level = {'gas':11, 'light':8, 'naphtha':8, 'heavy':6, 'diesel':7, 'oil':9, 'resist':7, 'cell':6}
    top = next((v for k, v in level.items() if k in name), 7)
    for y in range(5, 13):
        for x in (7, 8):
            if y < top:
                s.put(x, y, glass if x == 7 else glass_d)
            else:
                s.put(x, y, liquid_l if x == 7 else liquid_d)
    if 'gas' in name:
        for x, y in ((7, 7), (8, 9), (7, 10)):
            s.put(x, y, liquid_l)
    band = 10 if top < 10 else 8
    for x in range(6, 10):
        s.put(x, band, cap if x < 9 else capd)
    s.put(7, band, mix(cap, (255,255,255), .55))
    if 'heavy' in name:
        s.put(8, top+1, mix(liquid_l, (255,255,255), .3))


# Dusts and furnace charges -----------------------------------------------------------------------------------------
DUSTS = ('abrasive_paste activated_carrier alumina_charge chamotte coarse_flour coking_charge cracking_catalyst fireclay_charge '
 'glass_batch heater_alloy_charge hv_trial_charge iv_fuel_catalyst iv_nichrome_charge iv_platinum_sponge iv_spent_fuel_catalyst '
 'iv_tungstensteel_charge kanthal_charge lime_flux luv_hssg_charge luv_niobium_charge luv_palladium_charge luv_pgm_sludge '
 'luv_rhodium_sponge netherite_upgrade_charge ore_tailings ramming_mix refractory_mix sand_temper stainless_charge '
 'steel_furnace_charge titanium_reduction_charge vacuum_tile_mix zpm_nether_isotope_salt').split()
SECOND = {'coking':(40,38,36),'coke':(40,38,36),'alumina':(236,236,228),'fireclay':(196,120,72),'heater':(206,170,120),
 'hv_trial':(226,196,83),'nichrome':(196,190,176),'tungstensteel':(92,98,120),'kanthal':(214,184,128),'hssg':(84,112,110),
 'niobium':(176,164,196),'palladium':(226,226,214),'netherite':(76,58,62),'stainless':(204,214,220),'steel':(160,172,182),
 'titanium':(206,170,214),'platinum':(236,236,226),'rhodium':(232,214,222),'catalyst':(120,170,200),'carrier':(40,44,40)}
POCKETS = [(5,8),(8,6),(10,9),(6,10),(9,11),(4,9),(11,7),(7,8),(8,9),(3,10),(12,10),(6,6)]


def second_for(name, fallback):
    for k in sorted(SECOND, key=len, reverse=True):
        if k in name:
            return SECOND[k]
    return fallback


def dust(s, name):
    lo, mid, hi = s.q(.1), s.q(.5), s.q(.95)
    sec = second_for(name, hi)
    if 'charge' in name:
        # Metal or coke lumps mixed into the charge.
        for x, y in s.spots(POCKETS, 3+h(name) % 2, name, 'lump'):
            s.put(x, y, mix(sec, (255,255,255), .35)); s.put(x+1, y, sec); s.put(x, y+1, sec); s.put(x+1, y+1, deep(sec, .6))
    elif 'catalyst' in name or 'carrier' in name:
        # Extruded pellets.
        spent = 'spent' in name
        for x, y in s.spots(POCKETS, 5, name, 'pellet'):
            s.put(x, y, mix(sec, (255,255,255), .3) if not spent else deep(sec, .45)); s.put(x+1, y, deep(sec, .7))
    elif 'sponge' in name:
        for x, y in s.spots(POCKETS+[(7,5),(9,7),(5,11)], 7, name, 'pore'):
            s.put(x, y, deep(lo, .6)); s.put(x, y-1, mix(sec, (255,255,255), .2))
    elif any(k in name for k in ('paste','sludge','mix','mortar')):
        # Wet sheen and a drip.
        for x, y in ((6,5),(7,5),(5,6)):
            s.put(x, y, mix(hi, (255,255,255), .5))
        for x, y in s.spots([(4,12),(10,12),(7,12),(11,11)], 1, name, 'drip'):
            s.put(x, y, mid); s.put(x, y+1, lo, False)
        for x, y in s.spots(POCKETS, 4, name, 'aggregate'):
            s.put(x, y, mix(sec if 'refractory' in name or 'ramming' in name else lo, (255,255,255), .1))
    elif 'salt' in name:
        for x, y in s.spots(POCKETS, 3, name, 'cube'):
            s.put(x, y, (226,240,222)); s.put(x+1, y, (160,200,150)); s.put(x, y+1, (160,200,150)); s.put(x+1, y+1, (96,140,90))
        s.put(8, 4, (150,240,120))
    else:
        grain = {'glass':(210,240,250),'lime':(250,250,244),'chamotte':(190,96,60),'sand':(232,210,140),'flour':(240,230,200),
                 'tailings':(150,96,60)}
        g = next((v for k, v in grain.items() if k in name), hi)
        n = 6 if 'flour' in name or 'sand' in name else 5
        for x, y in s.spots(POCKETS+[(7,5),(9,7),(5,11),(10,11)], n, name, 'grain'):
            s.put(x, y, g)
            if 'chamotte' in name or 'tailings' in name:
                s.put(x+1, y, deep(g, .6))
    # Every pile gets a highlight cap so the top reads as a heap.
    s.put(7, 3, mix(hi, (255,255,255), .25)); s.put(8, 3, hi)


# Blanks, coupons, preforms -----------------------------------------------------------------------------------------
SLABS = ('clean_panel_blank drum_liner europa_phase_ceramic ev_alignment_coupon ev_engine_jacket ev_liner_preform final_polymer_preform '
 'final_serial_blank hand_forged_plate hv_alloy_coupon hv_circuit_preform iv_arc_plate iv_cable_jacket iv_stress_coupon '
 'luv_load_coupon luv_plasma_coupon phenolic_preform refractory_cast sintered_vacuum_tile stamped_bronze_blank '
 'uv_neutronium_coupon vacuum_tile_blank vacuum_treated_panel zpm_americium_coupon').split()


def slab(s, name):
    lo, mid, hi = s.q(.08), s.q(.5), s.q(1)
    dark = deep(lo, .55)
    hi = mix(hi, (255,255,255), .35)
    if 'coupon' in name:
        # Punched hanging hole and a test mark that moves with the test.
        s.put(12, 8, INK); s.put(11, 8, dark)
        mark = {'alignment':[(5,8),(7,8),(9,8)],'alloy':[(6,8),(7,9)],'stress':[(5,9),(6,8),(7,9),(8,8)],
                'load':[(6,7),(6,8),(6,9)],'plasma':[(7,7),(6,8),(8,8),(7,9)],'neutronium':[(5,8),(6,8),(8,8),(9,8)],
                'americium':[(7,8),(6,9),(8,9)]}
        for k, pts in mark.items():
            if k in name:
                for x, y in pts:
                    s.put(x, y, dark)
        t = tier_of(name)
        if t in TIERS:
            s.put(3, 9, TIERS[t]); s.put(4, 9, TIERS[t])
    elif 'preform' in name:
        for x in range(3, 13, 2):
            s.put(x, 9, dark)
        s.put(12, 9, hi)
    elif 'jacket' in name or 'liner' in name:
        for x in range(3, 13):
            s.put(x, 7, hi if x % 3 else mid); s.put(x, 10, dark)
    elif 'tile' in name or 'panel' in name:
        for x in range(2, 14):
            s.put(x, 9, dark)
        for y in range(6, 12):
            s.put(8, y, dark)
        if 'sintered' in name or 'treated' in name:
            for x, y in ((5,7),(11,8),(6,10)):
                s.put(x, y, hi)
    elif 'plate' in name:
        for x, y in ((4,8),(11,7),(7,10),(9,6)):
            s.put(x, y, hi); s.put(x, y+1, dark)
    elif 'serial' in name:
        for x in range(5, 11):
            s.put(x, 8, dark if x % 2 else hi)
    elif 'stamped' in name:
        for x, y in ((7,7),(8,7),(6,8),(9,8),(7,9),(8,9)):
            s.put(x, y, dark)
    else:
        for x, y in s.spots([(4,8),(6,7),(8,9),(10,8),(5,10),(9,10),(11,9),(7,8)], 5, name, 'speck'):
            s.put(x, y, dark if (x+y) % 2 else hi)


# Hot billets and targets -------------------------------------------------------------------------------------------
BILLETS = ('final_reinforced_billet gold_conductor_blank hot_aluminium_billet hot_clean_panel hot_hv_trial_billet hot_kanthal_billet '
 'hot_stainless_billet hot_titanium_billet iron_pressure_slug iv_hot_nichrome iv_hot_tungsten iv_hot_tungstensteel luv_hot_conductor '
 'luv_hot_hssg luv_hot_palladium uv_duranium_target uv_tritanium_preform zpm_europium_target zpm_hot_americium_coupon').split()
FACE = [(11,5),(12,5),(10,6),(11,6),(12,6),(13,6),(11,7),(12,7),(13,7),(11,8),(12,8),(13,8),(11,9),(12,9)]


def billet(s, name):
    glow = s.q(.75)
    core = mix(s.q(1), (255,255,255), .2)
    shade = deep(s.q(.6), .7)
    cx, cy = 12, 7
    if 'target' in name:
        for x, y in ((11,6),(13,6),(11,8),(13,8),(12,5),(12,9),(10,7),(14,7)):
            s.put(x, y, shade)
        s.put(cx, cy, (255,255,255))
    elif 'preform' in name or 'conductor' in name:
        for x, y in ((12,7),(12,8),(11,7),(11,8)):
            s.put(x, y, INK if 'preform' in name else (226,140,70))
    elif 'slug' in name:
        for x, y in ((13,4),(14,6),(14,10)):
            s.clear(x, y)
        s.put(12, 6, core)
    elif 'coupon' in name or 'panel' in name:
        for x in range(10, 14):
            s.put(x, 7, shade)
    elif 'reinforced' in name:
        for y in range(5, 10):
            s.put(12, y, shade)
        for x in range(11, 14):
            s.put(x, 7, shade)
    else:
        pats = [[(12,7)], [(11,7),(12,7),(13,7)], [(12,6),(12,7),(12,8)], [(11,6),(13,8)], [(11,8),(12,7),(13,6)]]
        for x, y in pats[h(name) % len(pats)]:
            s.put(x, y, shade)
    # Mill scale on the cooler body, placed per item.
    for x, y in s.spots([(3,8),(4,10),(5,7),(6,9),(7,11),(4,8),(6,11),(8,9),(5,9),(3,10)], 3, name, 'scale'):
        s.put(x, y, deep(s.q(.2), .7))
    s.put(9, 4, glow)


# Planetary ore forms -----------------------------------------------------------------------------------------------
LUMPS = [(4,7),(6,6),(9,5),(11,7),(5,9),(8,8),(10,9),(12,9),(3,9),(7,10),(6,4),(10,6)]
FLECK = {'copper':(232,148,78),'gold':(242,214,110),'iron':(170,92,60),'tin':(236,240,240),'bauxite':(196,104,70),
 'basalt':(28,28,30),'endstone':(236,232,170),'moon':(220,220,220),'mars':(196,84,50),'venus':(214,190,90),
 'mercury':(150,150,160),'glacio':(190,230,250),'ceres':(220,210,240),'europa':(180,220,240),'titan':(214,150,60),
 'chromite':(200,210,210),'tungstate':(240,200,80),'salt':(250,250,250),'tantalite':(150,90,80),'nickel':(170,210,140),
 'rutile':(220,80,50),'end_heavy':(170,120,210),'end':(170,120,210)}


def fleck_for(name, fallback):
    for k in sorted(FLECK, key=len, reverse=True):
        if k in name:
            return FLECK[k]
    return fallback


def grit(s, name):
    f = fleck_for(name, s.q(1))
    lo = deep(s.q(.1), .75)
    # A crack line through one lump and flecks of the ore mineral.
    crack = [[(5,8),(6,9)], [(9,6),(10,7)], [(7,9),(8,10)], [(11,8),(12,9)]][h(name, 'c') % 4]
    for x, y in crack:
        s.put(x, y, lo)
    for x, y in s.spots(LUMPS, 3+h(name) % 3, name, 'fleck'):
        s.put(x, y, f)


def washed(s, name):
    grit(s, name)
    drop = (196, 236, 250)
    for x, y in s.spots([(5,5),(8,4),(11,6),(4,8),(13,8),(9,10)], 2, name, 'drop'):
        s.put(x, y, drop); s.put(x, y+1, (110, 170, 200))


def concentrate(s, name):
    f = fleck_for(name, s.q(1))
    shapes = [['.a.','ala','.a.'], ['a.a','.l.','a.a'], ['al','la'], ['.a','al']]
    px = s.px
    # Swap the stock cyan sparkle for the mineral's own glint colour.
    for y in range(16):
        for x in range(8):
            c = px[x, y]
            if c[3] and c[2] > c[0]+30:
                t = lum(c)/255
                s.put(x, y, mix(deep(f, .6), (255,255,255), max(0, t-.3)), inside=False)
    shape = shapes[h(name) % len(shapes)]
    for x0, y0 in s.spots([(8,6),(10,8),(9,9),(11,5)], 1, name, 'glint'):
        for y, row in enumerate(shape):
            for x, ch in enumerate(row):
                if ch != '.':
                    s.put(x0+x, y0+y, f if ch == 'a' else mix(f, (255,255,255), .6))
    for x, y in s.spots(LUMPS, 2, name, 'heavy'):
        s.put(x, y, deep(f, .5))


CRYSTAL_CUTS = {
 'moon':[(6,4),(7,5),(8,6),(9,7)], 'mars':[(4,7),(5,8),(6,9),(7,10)], 'venus':[(10,4),(10,5),(10,6),(10,7)],
 'mercury':[(5,6),(6,6),(7,6),(8,6),(9,6)], 'glacio':[(8,3),(8,4),(8,5),(8,6),(8,7)], 'ceres':[(4,9),(6,8),(8,7),(10,6)],
 'europa':[(6,11),(7,10),(8,9),(9,8),(10,7)], 'titan':[(5,5),(6,7),(7,9),(8,11)]}


def crystal(s, name):
    planet = name.split('_')[1]
    line = deep(s.q(.1), .6)
    for x, y in CRYSTAL_CUTS.get(planet, []):
        s.put(x, y, line)
    f = fleck_for(planet, s.q(1))
    for x, y in s.spots([(5,7),(8,5),(9,9),(6,10),(10,8),(4,8)], 2, name, 'inclusion'):
        s.put(x, y, f)
    gx, gy = s.spots([(5,4),(9,3),(4,6),(11,4)], 1, name, 'glint')[0]
    s.put(gx, gy, (255,255,255))


# Lowest-detail sprites ---------------------------------------------------------------------------------------------
def fibre(s, name):
    lo, mid, hi = s.pal[0], s.pal[len(s.pal)//2], s.pal[-1]
    bp = s.bp
    # Strand shading: pale tips, darker roots, a mid tone between the two stock shades.
    for y in range(16):
        for x in range(16):
            if not s.solid(x, y):
                continue
            c = bp[x, y][:3]
            if c == hi and y > 9:
                s.put(x, y, mix(hi, mid, .45))
            elif c == mid and y < 6:
                s.put(x, y, mix(mid, hi, .55))
            elif c == lo and y > 10:
                s.put(x, y, deep(lo, .8))
    tips = [(x, y) for y in range(2, 6) for x in range(16) if s.solid(x, y)]
    if name == 'plant_fibre':
        for x, y in tips[::3]:
            s.put(x, y, (150,160,74))
        for x, y in [(x, y) for y in range(11, 15) for x in range(6) if s.solid(x, y)][::2]:
            s.put(x, y, (96,118,52))
    elif name == 'washed_fibre':
        for x, y in s.spots([(x, y) for y in range(4, 13) for x in range(2, 14)], 3, name, 'drop'):
            s.put(x, y, (206,236,246))
    elif name == 'retting_bundle':
        # Twine binding across the strands, plus a damp green tinge at the cut ends.
        for x in range(2, 12):
            for y in (x+1, x+2):
                if 7 <= y <= 13 and s.solid(x, y):
                    s.put(x, y, (120,84,52) if (x+y) % 2 else (86,60,38))
        for x, y in [(x, y) for y in range(12, 16) for x in range(6) if s.solid(x, y)]:
            s.put(x, y, mix(bp[x, y][:3], (90,120,60), .45))


def mould(s, name):
    lo, mid, hi = s.pal
    bp = s.bp
    for y in range(16):
        for x in range(16):
            c = bp[x, y][:3] if bp[x, y][3] else None
            if c == mid:
                # Cavity floor: shaded deeper toward the far wall.
                s.put(x, y, mix(deep(mid, .7), mid, min(1, max(0, (x-y+6)/10))))
            elif c == hi:
                s.put(x, y, mix(hi, (255,255,255), .25) if x+y < 17 else mix(hi, mid, .4))
    for x, y in ((12,8),(10,10),(8,11)):
        s.put(x, y, deep(lo, .7))


def laminate(s, name):
    lo, mid, hi = s.pal
    if 'circuit' in name:
        trace = (226,150,78)
        for x, y in ((7,5),(8,5),(9,5),(9,6),(10,6),(6,7),(7,7),(5,8),(6,8),(11,5),(12,5)):
            s.put(x, y, trace)
        s.put(8, 6, (250,210,140)); s.put(4, 8, (250,210,140))
        for x in range(3, 13, 2):
            s.put(x, 11, deep(trace, .6))
    elif 'neutron' in name:
        glow = (120,220,200)
        for x in range(3, 13):
            s.put(x, 10, glow if x % 2 else deep(glow, .6))
        for x, y in ((8,4),(10,5),(6,6),(9,7)):
            s.put(x, y, mix(hi, (255,255,255), .4))
    else:
        ply = deep(mid, .75)
        for x in range(2, 13):
            s.put(x, 11, ply); s.put(x, 13, mid)
        for x, y in ((8,4),(9,4),(7,5),(5,7),(10,6)):
            s.put(x, y, mix(hi, mid, .5))
        for x, y in ((6,6),(11,4)):
            s.put(x, y, (255,255,255))


def busbar(s, name):
    pal = s.pal
    lo, mid, hi = pal[0], pal[1], pal[-1]
    hole = deep(lo, .7)
    for x, y in ((11,4),(4,10)):
        s.put(x, y, hole); s.put(x+1, y-1, hi)
    band = (176,62,50) if 'flux' in name else (226,150,78)
    for x, y in ((7,6),(8,6),(6,7),(7,7),(5,8),(6,8)):
        s.put(x, y, band if (x+y) % 2 else deep(band, .7))
    if 'flux' in name:
        for x, y in ((9,4),(3,10),(13,3)):
            s.put(x, y, (150,220,200))


def mortar(s, name):
    lo, mid, hi = s.pal
    paste = (214,200,170)
    for x, y in ((7,6),(8,6),(6,7),(7,7),(8,7),(9,7)):
        s.put(x, y, paste)
    # Pestle leaning on the rim.
    for x, y in ((10,4),(11,3),(12,2),(13,1)):
        s.put(x, y, (150,120,96), inside=False)
    s.put(13, 1, (196,170,140), inside=False); s.put(10, 5, (110,86,70), inside=False)
    for x in range(3, 14):
        s.put(x, 12, deep(lo, .7))
    s.put(4, 10, hi); s.put(5, 9, hi)


def saw(s, name):
    lo, d2, mid, hi = s.pal[:4]
    bp = s.bp
    for y in range(16):
        for x in range(16):
            if not s.solid(x, y):
                continue
            c = bp[x, y][:3]
            centre = 7.5 if y < 8 else (3.5 if x < 8 else 10.5)
            if c == mid:
                s.put(x, y, mix(mid, hi, .35) if x < centre else deep(mid, .78))
            elif c == lo and y in (7, 14):
                s.put(x, y, d2 if x % 2 else lo)
    for x, y in ((7,2),(3,9),(10,9)):
        s.put(x, y, (255,255,255))


SINGLE = {'plant_fibre':fibre,'washed_fibre':fibre,'retting_bundle':fibre,'ingot_mould':mould,'circuit_laminate':laminate,
 'zpm_neutron_laminate':laminate,'uv_structural_laminate':laminate,'clay_mortar':mortar,'luv_busbar':busbar,
 'zpm_flux_busbar':busbar,'saw_teeth':saw}


def plan():
    jobs = {}
    for n in PAPER: jobs[n] = paper
    for n in FILTERS: jobs[n] = filters
    for n in AMPOULES: jobs[n] = ampoule
    for n in DUSTS: jobs[n] = dust
    for n in SLABS: jobs[n] = slab
    for n in BILLETS: jobs[n] = billet
    for n in 'basalt_grit copper_grit endstone_grit gold_grit iron_grit tin_grit'.split(): jobs[n] = grit
    for n in 'washed_bauxite washed_copper_grit washed_gold_grit washed_iron_grit washed_tin_grit'.split(): jobs[n] = washed
    for n in 'chromite_concentrate end_tungstate_concentrate luv_ceres_salt_concentrate luv_tantalite_concentrate nickel_concentrate purified_rutile zpm_end_heavy_concentrate'.split():
        jobs[n] = concentrate
    for planet in CRYSTAL_CUTS:
        jobs['mill_'+planet+'_grit'] = grit
        jobs['mill_'+planet+'_washed'] = washed
        jobs['mill_'+planet+'_heavy'] = concentrate
        jobs['mill_'+planet+'_crystal'] = crystal
    jobs.update(SINGLE)
    return jobs


def main():
    rebase = '--rebase' in sys.argv
    jobs = plan()
    stored = {}
    if BASES.exists() and not rebase:
        with ZipFile(BASES) as z:
            stored = {Path(n).stem: z.read(n) for n in z.namelist()}
    for name in jobs:
        if name not in stored:
            stored[name] = (ITEMS/(name+'.png')).read_bytes()
    with ZipFile(BASES, 'w', ZIP_DEFLATED) as z:
        for name in sorted(stored):
            zi = ZipInfo(name+'.png', date_time=(2026, 1, 1, 0, 0, 0)); zi.compress_type = ZIP_DEFLATED
            z.writestr(zi, stored[name])
    for name, fn in sorted(jobs.items()):
        base = Image.open(BytesIO(stored[name])).convert('RGBA')
        if base.size != (16, 16):
            raise ValueError(name+' base is not 16x16')
        s = Sprite(base)
        fn(s, name)
        s.img.save(ITEMS/(name+'.png'), optimize=True)
    print(len(jobs), 'item sprites given distinguishing details')


if __name__ == '__main__':
    main()
