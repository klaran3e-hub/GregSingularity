import {mkdirSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {png} from './png.mjs'

const assets = fileURLToPath(new URL('../addons/gtibd-core/resources/assets/ad_astra/', import.meta.url))
const size = 16

// Outline, rubber, deep shade, shade, shell, lit shell, edge light,
// trim, shaded trim, visor shadow, visor, visor reflection.
const symbols = 'XKDSMLHARVGB'
const palettes = {
  eva:        ['19242b','303e46','475864','6b818c','97adb7','c8d6da','f0f6f5','4ea9a5','367977','153548','286e8e','9be1ec'],
  heat:       ['281e20','443239','775346','ad6c47','d69661','ecc293','fff0d2','e37632','a94e30','58262d','a84425','ffd593'],
  cryo:       ['192c43','28475e','3d617e','648eae','a1c4dc','d1eaf1','f6ffff','589ddc','3e72b0','123b63','206c9c','a1ecff'],
  refractory: ['2d2721','463c33','625146','927960','c6a57c','e2c799','fff0c9','c88b45','876039','343e3c','637c6c','d5e1af'],
  pressure:   ['1c192a','302941','484065','69608a','938eb0','bdbbd3','e6e5f8','9b79c6','614d90','1d3350','3d678d','9cdbed'],
}

// Each row begins at the supplied x coordinate. A dot leaves an empty pixel.
const patterns = {
  helmet: [
    [4,'XXXXXXXX'],
    [2,'XXHHHHLLLLXX'],
    [1,'XHLLLLMMMMSSSX'],
    [1,'XHXXXXXXXXXXSX'],
    [0,'XAXBBBBGGVVVVXRX'],
    [0,'XAXBGGGGGVVVVXRX'],
    [0,'XAXVGGGGGGVVVXRX'],
    [0,'XAXVVVVVVVVVVXRX'],
    [0,'XAXXXXXXXXXXXXRX'],
    [1,'XLLLMMMSSSDDDX'],
    [2,'XLLLMMSSDDDX'],
    [2,'XXXMMAASDXXX'],
    [4,'XKDDDDKX'],
    [4,'XXXXXXXX'],
  ],
  chestplate: [
    [2,'XXXX....XXXX'],
    [1,'XHHLXXXXLHLMSX'],
    [0,'XHHLLKDDDKLLMMSX'],
    [0,'XHLLLMMMMMLMMSSX'],
    [0,'XLLMDLLMMDSMSDDX'],
    [0,'XLLMDLKKMDSMSDDX'],
    [0,'XAAMDLKGGDSRRDKX'],
    [0,'XAAMDLDAADSSSDKX'],
    [0,'XXXLMMDDMMSDDXXX'],
    [3,'XLLMMMMSSX'],
    [3,'XLLMMMSSDX'],
    [3,'XAAARRARRX'],
    [3,'XDDMMMDDDX'],
    [3,'XXXXXXXXXX'],
  ],
  leggings: [
    [3,'XXXXXXXXXX'],
    [2,'XHHLLLLMSSDX'],
    [2,'XLAAAMMRRRDX'],
    [2,'XLLLMSMSSDDX'],
    [2,'XLMLMXXMSSDX'],
    [2,'XLMLX..XMSDX'],
    [2,'XLAMX..XARDX'],
    [2,'XLAMX..XARDX'],
    [2,'XLMLX..XMSDX'],
    [2,'XLMMX..XMSDX'],
    [2,'XMMMX..XSDDX'],
    [2,'XDMMX..XDDDX'],
    [2,'XXXXX..XXXXX'],
  ],
  boots: [
    [3,'XXXX.XXXX'],
    [2,'XHHLX.XLMSX'],
    [2,'XLLMX.XLMSX'],
    [2,'XLLMX.XLMSX'],
    [2,'XAAMX.XARSX'],
    [2,'XLLMX.XLMSX'],
    [1,'XHLLMX.XLMMMX'],
    [1,'XHLLMX.XLMMMX'],
    [0,'XHLLMMX.XLLMMSX'],
    [0,'XLLMMSX.XLMMSSX'],
    [0,'XDDDDKX.XDDDDKX'],
    [0,'XXXXXXX.XXXXXXX'],
  ],
}

// Keep the equipment silhouettes consistent. Panels reflect each suit's purpose.
const panels = {
  eva: {},
  heat: {
    helmet: {9: [1,'XLLLAAMMRRSDDX'], 10: [2,'XLLDAADDKDDX']},
    chestplate: {3: [0,'XHAALMMMMMLRRSSX'], 7: [0,'XAAMDLKRRDSSSDKX']},
    boots: {4: [2,'XAARX.XARRX'], 10: [0,'XRDDDKX.XRDDDKX']},
  },
  cryo: {
    helmet: {2: [1,'XHHHHLLLMMLSSX'], 11: [3,'XXMLLMMXXX'], 12: [3,'XAAARRRRDX'], 13: [3,'XXXXXXXXXX']},
    chestplate: {3: [0,'XHHLLMMMMMLLMSSX'], 10: [3,'XHLMMMMMSX'], 11: [3,'XDDDMMDDDX']},
    leggings: {7: [2,'XHAAX..XARRX'], 8: [2,'XLAAX..XARRX']},
    boots: {4: [2,'XLLMX.XLMSX'], 8: [0,'XHHLLMX.XLLLMSX'], 10: [0,'XAAADKX.XRRDDKX']},
  },
  refractory: {
    helmet: {1: [2,'XXHHLHLLSLXX'], 9: [1,'XLLLMMMSSDDDDX'], 10: [2,'XDLDMDDSDKDX'], 11: [3,'XADDDDDDRX']},
    chestplate: {5: [0,'XLLMDLDDMDSMSDDX'], 10: [3,'XLLMDDMMSX'], 11: [3,'XDDDAARDDX']},
    leggings: {2: [2,'XLDDAMMRDDDX'], 11: [2,'XRAAX..XRRDX']},
    boots: {4: [2,'XLARX.XLARX'], 9: [0,'XLLAADX.XLARRDX']},
  },
  pressure: {
    helmet: {0: [3,'XXXXXXXXXX'], 1: [2,'XHHHHHLLLLSX'], 10: [1,'XDSDMMMSSKDDKX'], 11: [2,'XXLDDMMDDXXX']},
    chestplate: {3: [0,'XHAALMMMMMLRRSSX'], 5: [0,'XLLMDAKKMDSMSDDX'], 6: [0,'XAAMDDGBDDSRRDKX'], 7: [0,'XAAMDDKKDDSSSDKX']},
    leggings: {3: [2,'XLLLMKMSDDDX'], 6: [2,'XLAAX..XARRX'], 7: [2,'XLARX..XARRX']},
    boots: {3: [2,'XALMX.XRDSX'], 4: [2,'XAAMX.XRRSX'], 9: [0,'XLLAMDX.XLRRSDX']},
  },
}

const art = Object.fromEntries(Object.entries(panels).map(([form, pieces]) => [form,
  Object.fromEntries(Object.entries(patterns).map(([slot, rows]) => [slot,
    rows.map((row, y) => pieces[slot]?.[y] ?? row),
  ])),
]))

function rgba(hex) {
  return [Number.parseInt(hex.slice(0,2),16), Number.parseInt(hex.slice(2,4),16), Number.parseInt(hex.slice(4,6),16), 255]
}

function rasterize(rows, palette, id) {
  const top = Math.floor((size - rows.length) / 2)
  const pixels = Buffer.alloc(size * size * 4)
  if (top < 0) throw new Error('Too tall: ' + id)
  rows.forEach(([start, row], y) => {
    if (start < 0 || start + row.length > size) throw new Error('Row outside canvas: ' + id + ' y=' + y + ' (' + row.length + ')')
    Array.from(row).forEach((symbol, x) => {
      if (symbol === '.') return
      if (!palette[symbol]) throw new Error('Unknown pixel ' + symbol + ' in ' + id)
      pixels.set(palette[symbol], ((top + y) * size + start + x) * 4)
    })
  })
  return pixels
}

function write(file, contents) {
  mkdirSync(dirname(file), {recursive: true})
  writeFileSync(file, contents)
}

const sprites = Object.entries(art).map(([form, pieces]) => {
  const palette = Object.fromEntries(Array.from(symbols, (symbol, i) => [symbol, rgba(palettes[form][i])]))
  return Object.entries(pieces).map(([slot, rows]) => {
    const suffix = form === 'eva' && slot === 'chestplate' ? 'chest' : slot
    const id = 'gregsingularity_' + form + '_' + suffix
    return {id, pixels: rasterize(rows, palette, id)}
  })
})

for (const {id, pixels} of sprites.flat()) {
  write(join(assets, 'textures/item', id + '.png'), png(size, size, pixels))
  write(join(assets, 'models/item', id + '.json'), JSON.stringify({
    parent: 'minecraft:item/generated', textures: {layer0: 'ad_astra:item/' + id},
  }, null, 2) + '\n')
}

function makePreview() {
  const pad = 15, cell = 96, pitch = 108, scale = 5
  const width = 2 * pad + 4 * pitch + 104, height = 2 * pad + 5 * pitch
  const out = Buffer.alloc(width * height * 4)
  function rect(x, y, w, h, color) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) out.set(color, (yy * width + xx) * 4)
    }
  }
  function blit(pixels, x, y, zoom) {
    for (let sy = 0; sy < size; sy++) {
      for (let sx = 0; sx < size; sx++) {
        const offset = (sy * size + sx) * 4
        if (pixels[offset + 3]) rect(x + sx * zoom, y + sy * zoom, zoom, zoom, pixels.subarray(offset, offset + 4))
      }
    }
  }
  const dark = rgba('1c232a'), stroke = rgba('3d4953'), slot = rgba('a1a7a8')
  const lightSlot = rgba('8b8b8b'), darkSlot = rgba('242b31')
  rect(0,0,width,height,dark)
  sprites.forEach((pieces, row) => {
    const y = pad + row * pitch
    pieces.forEach(({pixels}, col) => {
      const x = pad + col * pitch
      rect(x,y,cell,cell,stroke)
      rect(x + 1,y + 1,cell - 2,cell - 2,slot)
      blit(pixels, x + 8, y + 8, scale)
      for (const [top, fill] of [[y + 23, lightSlot], [y + 52, darkSlot]]) {
        const nativeX = pad + 4 * pitch + 6 + col * 22
        rect(nativeX,top,18,18,stroke)
        rect(nativeX + 1,top + 1,16,16,fill)
        blit(pixels, nativeX + 1, top + 1, 1)
      }
    })
  })
  return png(width, height, out)
}

if (process.argv[2]) write(process.argv[2], makePreview())
