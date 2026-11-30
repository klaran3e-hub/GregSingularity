import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { png } from '../png.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../addons/gtibd-core/resources/assets')
const texture = join(root, 'gtibd_core/textures/block/expedition')
const models = join(root, 'ad_astra/models/block')
const items = join(root, 'ad_astra/models/item')
for (const directory of [texture, models, items]) mkdirSync(directory, { recursive: true })

const directions = ['north', 'south', 'west', 'east', 'up', 'down']
const rgb = (hex, n) => [(hex >> 16) + n, (hex >> 8 & 255) + n, (hex & 255) + n, 255]
const jag = (x, y, seed) => ((Math.imul(x + 83, 77347) ^ Math.imul(y + 51, 30091) ^ Math.imul(seed, 45863)) >>> 4) % 7 - 3
function raster(name, base, shade, frames = 1) {
  const out = Buffer.alloc(16 * 16 * 4 * frames)
  for (let frame = 0; frame < frames; frame++) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const accent = shade(x, y, frame)
      const offset = ((frame * 16 + y) * 16 + x) * 4
      for (const [i, c] of rgb(accent ?? base, jag(x, y, name.length)).entries()) {
        out[offset + i] = Math.max(0, Math.min(255, c))
      }
    }
  }
  writeFileSync(join(texture, name + '.png'), png(16, 16 * frames, out))
  if (frames > 1) writeFileSync(join(texture, name + '.png.mcmeta'), JSON.stringify({ animation: { frametime: 5, interpolate: true } }))
}

const plate = (base, dark, light) => (x, y) => {
  if (x === 0 || y === 0) return light
  if (x === 15 || y === 15) return dark
  if ((x === 2 || x === 13) && (y === 2 || y === 13)) return 0x8e9995
  if (y === 12 || x === 14) return dark
  return base
}
for (const [n, base, dark, light] of [
  ['steel', 0x526368, 0x2c383b, 0x7e8b87],
  ['shell', 0x33444b, 0x202b33, 0x586970],
  ['seal', 0x272d31, 0x151917, 0x3e4545],
  ['ceramic', 0xb0b4a7, 0x7c8b88, 0xd7dbca],
  ['nickel', 0x82938d, 0x53696a, 0xc4c8b9],
  ['copper', 0x9e6747, 0x623f2b, 0xd69c6c],
  ['insulation', 0x5e7d91, 0x30455b, 0x90adb6],
  ['rubber', 0x232a33, 0x17212a, 0x3d4652],
  ['hinge', 0x4a5354, 0x252c27, 0x7b8a78],
  ['field', 0x357270, 0x214e50, 0x70aaa3]
]) raster(n, base, plate(base, dark, light))

raster('heat_sink', 0x242d30, (x, y) => x % 4 === 0 ? 0x86928a : x % 4 === 1 ? 0x586667 : (y % 8 < 2 ? 0x394444 : 0x232a29))
raster('vent', 0x2a383a, (x, y) => x === 0 || x === 15 ? 0x6e807c : y % 4 < 2 ? 0x101c24 : 0x43534f)
raster('hazard', 0x9c733e, (x, y) => (x + y) % 8 < 4 ? 0xb58745 : 0x322f2c)
raster('fiducial', 0x313f45, (x, y) => x === 8 || y === 8 || (x > 3 && x < 13 && (y === 3 || y === 12)) ? 0xd0a960 : null)
raster('solar', 0x173554, (x, y) => {
  if (x % 5 === 0 || y % 5 === 0) return 0x90988b
  if ((x + y) % 10 < 2) return 0x305879
  return ((x % 5) === 1 || (y % 5) === 1) ? 0x294968 : null
})
raster('solar_live', 0x1a3956, (x, y) => x % 5 === 0 || y % 5 === 0 ? 0x8e9a94 :
  ((x + y) % 10 < 2 ? 0x3e6588 : 0x274967))
raster('glass', 0x1c3338, (x, y) => x < 2 || y < 2 ? 0x4b6a68 :
  (x + y < 10 ? 0x405b5d : (x > 13 || y > 13 ? 0x101d27 : null)))
raster('gasket', 0x36383a, (x, y) => (x - y) % 4 === 0 ? 0x515651 : 0x242a2c)
raster('frosted', 0x4d7182, (x, y) => (Math.abs(x - y) % 5 === 0 || (x + y) % 7 === 0) ? 0x8cc6cf : null)
raster('bolts', 0x637272, (x, y) => (Math.abs(x-7.5)+Math.abs(y-7.5) > 8) ? 0x435052 : 0x99a39b)
const channelColors = { oxygen: 0x6dc8c5, heat: 0xde8c52, cryo: 0x7faacc, power: 0xb5c469, fuel: 0xd7ac65, gravity: 0xa899d1 }
for (const [name, color] of Object.entries(channelColors)) {
  raster(name + '_off', 0x263638, (x, y) => {
    if (x === 0 || y === 0) return 0x5b706d
    if (x === 15 || y > 13) return 0x162126
    return (y === 11 && x % 4 === 1) || (y < 7 && ((x + y) % 9) === 1) ? 0x596d6a : null
  })
  raster(name, 0x233738, (x, y, f) => {
    if (x === 0 || y === 0) return 0x708480
    if (x === 15 || y > 13) return 0x202c2f
    if (y === 11 && x % 4 === 1) return x < 5 + f * 3 ? color : 0x57706b
    const sweep = 2 + (f * 2 + Math.floor(3 * Math.sin(x * .63)) + 11) % 10
    return y === sweep && x > 1 && x < 14 ? color : null
  }, 6)
}
for (const [i, color] of [0x33403f, 0xca6451, 0xd78f4c, 0xd1b459, 0xa7bc6d, 0x6aaec1].entries()) {
  raster('charge_' + i, 0x23383a, (x, y) => {
    if (x === 0 || y === 0) return 0x689592
    if (x === 15 || y === 15) return 0x142328
    if (y > 4 && y < 12 && x < 2 + i * 2.5 && x % 3 !== 1) return color
    return 0x31474a
  })
}

const shape = () => []
function add(parts, from, to, surfaces, rotation) {
  const faces = Object.fromEntries(directions.map(side => {
    const name = typeof surfaces === 'string' ? surfaces : surfaces[side] ?? surfaces.side ?? 'steel'
    return [side, { uv: [0, 0, 16, 16], texture: '#' + name }]
  }))
  parts.push({ from, to, ...(rotation && { rotation }), faces })
}
function slit(parts, x, y, z, w, h, t, material) {
  add(parts, [x, y, z], [x + w, y + h, z + t], material)
}
function rotate(angle, axis, origin) { return { angle, axis, origin, rescale: false } }

function frame(parts, material = 'shell') {
  add(parts, [0, 0, 0], [16, 1.25, 16], { side: 'gasket', up: 'steel' })
  add(parts, [1, 1.25, 1.25], [15, 14.8, 15], material)
  add(parts, [.55, 14.8, .7], [15.45, 15.6, 15.5], { up: 'steel', side: 'seal' })
  for (const x of [.65, 13.85]) {
    slit(parts, x, 1.26, .63, 1.5, 13.45, 1.0, 'steel')
    for (const y of [2.1, 12.8]) slit(parts, x+.32, y, .35, .7, .7, .31, 'bolts')
  }
  for (const x of [.6, 14.9]) slit(parts, x, 4.3, 4.2, .5, 7.3, 7.5, 'heat_sink')
}
function screen(parts, x, y, w, h, signal, z = .51) {
  slit(parts, x, y, z, w, h, .78, 'seal')
  slit(parts, x + .36, y+.35, z-.13, w-.72, h-.7, .14, { north: signal, side: 'gasket' })
}
function flange(parts, x, y, z, type) {
  slit(parts, x-.3, y-.3, z, 3.7, 3.7, .6, 'steel')
  slit(parts, x+.2, y+.2, z-.45, 2.7, 2.7, .52, type)
  slit(parts, x+.8, y+.8, z-.51, 1.5, 1.5, .16, 'gasket')
}
function valve(parts, x, y, z, material = 'nickel') {
  add(parts, [x-1.4, y, z-1.4], [x+1.4, y+1.75, z+1.4], material)
  add(parts, [x-1.65, y+1.75, z-.46], [x+1.65, y+2.26, z+.46], 'gasket')
}
function frameRack(parts, signal) {
  add(parts, [0.1, 0, .1], [15.9, 1.65, 15.9], { up: 'vent', side: 'steel' })
  for (const z of [2, 12]) for (const x of [2, 12]) {
    slit(parts, x-.45, 1.65, z-.45, 2.0, 1.25, 2, 'gasket')
    slit(parts, x-.15, 2.89, z-.15, 1.4, 12.3, 1.4, 'steel')
  }
  slit(parts, 1.25, 15.2, 1.35, 13.5, .68, 2.2, 'nickel')
  slit(parts, 1.25, 15.2, 12.4, 13.5, .68, 2.2, 'nickel')
  slit(parts, 2.25, 6.4, .77, 11.5, 1, 1.65, 'hazard')
  screen(parts, 4.1, 2.24, 7.8, 3.48, signal, .63)
}
function tank(parts, x, z, radius, height, material) {
  const inset = radius * .27
  add(parts, [x - radius, 4, z - radius + inset], [x + radius, height, z + radius - inset], material)
  add(parts, [x - radius + inset, 4.02, z - radius], [x + radius - inset, height-.03, z + radius], material)
  add(parts, [x - radius + .2, 3.5, z - radius + .2], [x + radius - .2, 4.25, z + radius - .2], 'steel')
  add(parts, [x - radius + .2, height - .6, z - radius + .2], [x + radius - .2, height+.42, z + radius - .2], 'nickel')
  valve(parts, x, height+.42, z, 'copper')
}

function model(name, elements) {
  const textures = { particle: 'gtibd_core:block/expedition/steel' }
  for (const elem of elements) for (const face of Object.values(elem.faces)) {
    const key = face.texture.slice(1)
    textures[key] = 'gtibd_core:block/expedition/' + key
  }
  const output = { parent: 'minecraft:block/block', textures, elements }
  writeFileSync(join(models, name + '.json'), JSON.stringify(output))
}
function item(name, parent = name) {
  writeFileSync(join(items, name + '.json'), JSON.stringify({ parent: 'ad_astra:block/' + parent }))
}
function paired(name, family, create) {
  for (const on of [false, true]) {
    const parts = shape()
    create(parts, family + (on ? '' : '_off'), on)
    model(name + (on ? '_on' : ''), parts)
  }
  item(name)
}

paired('oxygen_loader', 'oxygen', (p, signal) => {
  frameRack(p, signal)
  tank(p, 5.1, 8.5, 2.1, 12.1, 'ceramic')
  tank(p, 10.9, 8.5, 2.1, 12.1, 'insulation')
  slit(p, 4.25, 7.8, 5.69, 7.5, 1.1, .8, 'field')
  flange(p, 6.47, 8.6, 3.8, 'oxygen_off')
  slit(p, 6.1, 5.6, 11.7, 3.9, 8, .38, 'heat_sink')
})

paired('oxygen_distributor', 'oxygen', (p, signal) => {
  add(p, [2, 0, 2], [14, 2, 14], { side: 'steel', up: 'seal' })
  add(p, [3, 2, 3], [13, 5.2, 13], 'vent')
  add(p, [2.55, 5.2, 2.55], [13.45, 6.22, 13.45], 'steel')
  add(p, [4, 6.22, 4], [12, 6.72, 12], { side: 'field', up: signal })
  for (const x of [3, 12]) for (const z of [3, 12]) slit(p, x, 6.23, z, .9, .32, .9, 'bolts')
})

paired('oxygen_sensor', 'oxygen', (p, signal, on) => {
  frame(p, 'seal')
  slit(p, 3.2, 3.2, .68, 9.6, 8.4, .59, 'ceramic')
  slit(p, 5.1, 4.4, .49, 5.8, 5.2, .21, 'rubber')
  slit(p, 6.9, 5.1, .39, 2.2, 3.8, .13, on ? 'oxygen' : 'oxygen_off')
  for (const x of [3.7, 10.4]) slit(p, x, 11.95, .67, 1.85, 1.35, .62, 'vent')
})

paired('gravity_normalizer', 'gravity', (p, signal) => {
  add(p, [2, 0, 2], [14, 2.3, 14], { side: 'steel', up: 'shell' })
  add(p, [3.3, 2.3, 3.3], [12.7, 3.15, 12.7], 'copper')
  for (const [x, z] of [[3,3],[10,3],[3,10],[10,10]]) {
    slit(p, x, 3.16, z, 2.85, 2.65, 2.85, { side: 'copper', up: 'ceramic' })
  }
  add(p, [5.2, 3.15, 5.2], [10.8, 5.28, 10.8], 'field')
  add(p, [5.65, 5.28, 5.65], [10.35, 5.77, 10.35], { side: 'seal', up: signal })
})

paired('compressor', 'power', (p, signal, on) => {
  frameRack(p, signal)
  slit(p, 3.4, 6.88, 4.5, 9.2, 1.95, 7.4, { up: 'fiducial', side: 'steel' })
  slit(p, 5, 13.1, 5.7, 6, 2.25, 5.3, 'copper')
  let y = on ? 9.1 : 11
  slit(p, 6.6, y, 7.2, 2.8, 13.1-y, 2.8, 'nickel')
  slit(p, 4.55, y-.68, 5.72, 6.9, .68, 5.7, { down: 'ceramic', side: 'hinge' })
  slit(p, 3.7, 9.5, 12.9, 8.6, 3.1, 1.25, 'heat_sink')
})

paired('cryo_freezer', 'cryo', (p, signal, on) => {
  frame(p, 'insulation')
  slit(p, 2.45, 3, .56, 11.1, 8.4, .73, { north: on ? 'frosted' : 'ceramic', side: 'gasket' })
  slit(p, 3.2, 4.25, .40, 5.8, 5.15, .24, 'glass')
  for (const y of [4.2, 9.8]) slit(p, 2.77, y, .32, 1.25, 1.05, .34, 'hinge')
  slit(p, 11.45, 5.8, .12, .9, 3.9, .47, 'copper')
  screen(p, 6.4, 11.8, 6.45, 2.45, signal)
})

paired('etrionic_blast_furnace', 'heat', (p, signal, on) => {
  frame(p)
  slit(p, 2.54, 3.4, .55, 10.92, 9.35, .76, 'ceramic')
  slit(p, 4.3, 5.2, .35, 7.4, 5.7, .24, on ? 'heat' : 'rubber')
  slit(p, 4.25, 4.6, .22, 7.5, .6, .25, 'copper')
  slit(p, 10.45, 9.1, .06, 2.4, .68, .36, 'nickel')
  for (const x of [4.55, 8.95]) slit(p, x, 13.41, 5.25, 2.0, 2.56, 5.1, 'vent')
  screen(p, 4, 1.67, 8, 1.45, signal)
})

paired('fuel_refinery', 'fuel', (p, signal, on) => {
  frameRack(p, signal)
  tank(p, 5.35, 8.3, 2.43, 12.5, 'nickel')
  tank(p, 10.72, 8.8, 2.05, 10.8, 'copper')
  for (const y of [5.3, 8.0, 10.4]) slit(p, 2.72, y, 5.92, 5.26, .48, .83, 'steel')
  slit(p, 10.1, 5.25, 6.37, 1.12, 4.98, .52, on ? 'fuel' : 'glass')
  flange(p, 3.7, 7.2, 4.86, 'hazard')
})

paired('water_pump', 'oxygen', (p, signal, on) => {
  add(p, [1, 0, 1], [15, 1.75, 15], { up: 'steel', side: 'gasket' })
  slit(p, 3, 1.75, 4.5, 10, 7.7, 8.8, { side: 'heat_sink', up: 'shell' })
  slit(p, 4.3, 2.7, 2.1, 7.4, 5.9, 2.6, 'steel')
  flange(p, 6.5, 4.25, 2, 'oxygen_off')
  valve(p, 10.1, 9.45, 8.25, 'field')
  screen(p, 3.4, 9.5, 5.47, 2.44, signal, 4.3)
})

paired('solar_panel', 'power', (p, signal, on) => {
  add(p, [1.4, 0, 1.4], [14.6, 1.35, 14.6], { up: 'steel', side: 'seal' })
  add(p, [6.2, 1.35, 6.1], [9.8, 4.36, 9.9], 'hinge')
  add(p, [1, 4.6, 1], [15, 5.7, 15], { side: 'nickel', up: on ? 'solar_live' : 'solar' },
    rotate(22.5, 'x', [8, 4.35, 8]))
  screen(p, 4.5, 1.5, 7, 2.55, signal, 5.8)
})

for (const [level, name] of ['empty','red','orange','yellow','green','blue'].entries()) {
  const p = shape()
  frameRack(p, 'charge_' + level)
  slit(p, 4, 2.64, 5, 8, 1.2, 7.4, { up: 'fiducial', side: 'ceramic' })
  slit(p, 6.9, 3.86, 7.1, 2.2, 8.76, 2.3, 'nickel')
  for (const y of [5, 7.95, 10.8]) slit(p, 4.8, y, 5.3, 6.4, .68, 5.8, 'copper')
  slit(p, 5.85, 12.62, 6.25, 4.3, 2.42, 4.35, { side: 'insulation', up: 'charge_' + level })
  model('energizer_' + name, p)
}
item('energizer', 'energizer_empty')
for (const [name, big] of [['gas_tank', false], ['large_gas_tank', true]]) {
  const p = shape()
  slit(p, 2, .2, 2, 12, 1.8, 12, 'steel')
  tank(p, 8, 8.5, big ? 5.45 : 3.98, 12.3, 'ceramic')
  slit(p, 5.35, 7.6, big ? 2.67 : 4.16, 5.3, 1, .6, 'field')
  screen(p, 6, 8.6, 4, 2.12, 'oxygen_off', big ? 2.49 : 3.96)
  model(name, p)
  item(name)
}

const native = process.argv[2]
if (native) {
  const stateRoot = join(root, 'ad_astra/blockstates')
  mkdirSync(stateRoot, { recursive: true })
  const activeModels = new Set(['gravity_normalizer', 'oxygen_distributor', 'solar_panel', 'water_pump'])
  const frontFaces = ['compressor','cryo_freezer','etrionic_blast_furnace','fuel_refinery','oxygen_loader',
    'oxygen_sensor','energizer','solar_panel','water_pump']
  for (const name of new Set([...activeModels, ...frontFaces])) {
    const path = join(native, name + '.json')
    const states = JSON.parse(readFileSync(path, 'utf8'))
    const front = frontFaces.includes(name) && Object.entries(states.variants)
      .find(([key]) => key.includes('facing=north'))?.[1]?.y === 180
    for (const [selector, model] of Object.entries(states.variants)) {
      if (selector.includes('lit=true') && activeModels.has(name)) model.model += '_on'
      if (front) model.y = ((model.y || 0) + 180) % 360
    }
    writeFileSync(join(stateRoot, name + '.json'), JSON.stringify(states))
  }
}

const beacon = shape()
add(beacon, [.8, 0, .8], [15.2, 1.4, 15.2], {up:'steel', side:'gasket'})
add(beacon, [3, 1.4, 3], [13, 3.5, 13], {up:'nickel', side:'hazard'})
for (const x of [3.1, 11.7]) for (const z of [3.1, 11.7])
  slit(beacon, x, 3.51, z, 1.15, .32, 1.15, 'bolts')
add(beacon, [5.18, 3.5, 5.18], [10.82, 6.55, 10.82], 'shell')
for (const x of [5.15, 10.12]) slit(beacon, x, 6.55, 5.01, .73, 4.92, .75, 'hinge')
add(beacon, [6.13, 6.55, 6.13], [9.87, 11.44, 9.87], { side: 'oxygen', up: 'glass' })
add(beacon, [5.1, 11.44, 5.1], [10.9, 12.42, 10.9], {side:'nickel', up:'steel'})
add(beacon, [6.9, 12.42, 6.9], [9.1, 14.3, 9.1], 'copper')
add(beacon, [6.31, 14.3, 6.31], [9.69, 15.23, 9.69], {up:'oxygen', side:'field'})
screen(beacon, 5.85, 3.87, 4.3, 1.87, 'oxygen_off', 4.89)
model('gregsingularity_navigation_beacon', beacon)
item('gregsingularity_navigation_beacon')
const stateRoot = join(root, 'ad_astra/blockstates')
mkdirSync(stateRoot,{recursive:true})
writeFileSync(join(stateRoot,'gregsingularity_navigation_beacon.json'), JSON.stringify({
  variants: { '': { model: 'ad_astra:block/gregsingularity_navigation_beacon' } }
}))

function bakeAirlock(nativeRoot) {
  raster('airlock_lock', 0x415354, (x,y) =>
    y < 2 || y > 12 ? 0x859397 : x % 4 < 2 ? 0xc99b52 : 0x3a3f3d)
  const rgba = Buffer.alloc(64 * 64 * 4)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    let tone = 0x778981
    const side = x < 5 || x >= 59
    if (side) tone = x % 3 === 0 ? 0x758587 : 0x3c4e57
    if (y < 5 || y > 58 || y === 30 || y === 31 || y === 32) tone = 0x2b373e
    if (y === 7 || y === 56 || x === 6 || x === 58) tone = 0xa7b3aa
    const latch = x > 48 && x < 59 && y > 19 && y < 46
    if (latch) tone = y % 8 > 2 && x > 50 && x < 57 ? 0xb88a51 : 0x33464a
    const main = x > 12 && x < 46 && y > 13 && y < 49
    if (main && (x===13||x===45||y===14||y===47)) tone = 0xa6b3a5
    if (main && (x===14||x===44||y===15||y===46)) tone = 0x465a5e
    if (x > 15 && x < 43 && y > 18 && y < 44) tone = y % 9 < 2 ? 0x6e827f : 0x839388
    if (x > 21 && x < 38 && y > 26 && y < 36) tone = x%5 < 2 ? 0x8fb3a8 : 0x35494a
    if (y >= 49 && y <= 53 && x > 10 && x < 52) tone = (x + y) % 13 < 5 ? 0xc09150 : 0x344142
    const p = (y*64+x)*4
    for (const [i,c] of rgb(tone, jag(x,y,4)).entries()) rgba[p+i] = Math.max(0,Math.min(255,c))
  }
  writeFileSync(join(texture,'airlock_panel.png'),png(64,64,rgba))
  for (const name of ['airlock','airlock_flipped']) {
    const source = JSON.parse(readFileSync(join(nativeRoot,name+'.json'),'utf8'))
    source.textures = {
      particle: 'gtibd_core:block/expedition/steel',
      main: 'gtibd_core:block/expedition/airlock_panel',
      gasket: 'gtibd_core:block/expedition/gasket',
      bolt: 'gtibd_core:block/expedition/airlock_lock',
    }
    for (const el of source.elements) {
      for (const [side, face] of Object.entries(el.faces)) {
        if (side === 'north' || side === 'south') {
          const a=el.from, b=el.to
          let l = a[0] / 2, r = b[0] / 2
          if ((name === 'airlock_flipped') !== (side === 'north')) [l,r] = [16-r,16-l]
          face.uv = [Math.max(0,l),Math.max(0,(32-b[1])/3),Math.min(16,r),Math.min(16,(32-a[1])/3)]
          face.texture = '#main'
        } else {
          face.uv = [0,0,16,16]
          face.texture = side === 'east' || side === 'west' ? '#gasket' : '#bolt'
        }
      }
    }
    writeFileSync(join(models,name+'.json'),JSON.stringify(source))
  }
  const icon = shape()
  add(icon,[2,0,5],[14,16,11],{ north:'airlock_panel',south:'airlock_panel',side:'gasket' })
  add(icon,[1.2,.5,4.5],[2.15,15.5,11.4],'steel')
  add(icon,[13.9,.5,4.5],[14.8,15.5,11.4],'steel')
  model('expedition_airlock_item',icon)
  item('airlock','expedition_airlock_item')
}
if (native) bakeAirlock(join(native,'../models/block'))
