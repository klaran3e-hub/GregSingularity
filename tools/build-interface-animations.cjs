const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')

const config = path.resolve(__dirname, '../pack/overrides/config')
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const crcTable = Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  return value >>> 0
})

function chunk(type, data) {
  const output = Buffer.alloc(data.length + 12)
  output.writeUInt32BE(data.length)
  output.write(type, 4, 'ascii')
  data.copy(output, 8)
  let crc = 0xffffffff
  for (const byte of output.subarray(4, -4)) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff]
  output.writeUInt32BE((crc ^ 0xffffffff) >>> 0, output.length - 4)
  return output
}

function integerBytes(...values) {
  const data = Buffer.alloc(values.length * 4)
  values.forEach((value, index) => data.writeUInt32BE(value, index * 4))
  return data
}

function writeAnimation(relative, width, height, frameCount, delay, paint, plays = 0) {
  const header = Buffer.concat([integerBytes(width, height), Buffer.from([8, 6, 0, 0, 0])])
  const animated = frameCount > 1
  const parts = [signature, chunk('IHDR', header)]
  if (animated) parts.push(chunk('acTL', integerBytes(frameCount, plays)))
  let sequence = 0
  for (let frame = 0; frame < frameCount; frame++) {
    const bounds = integerBytes(sequence++, width, height, 0, 0)
    const timing = Buffer.alloc(6)
    timing.writeUInt16BE(delay, 0)
    timing.writeUInt16BE(1000, 2)
    if (animated) parts.push(chunk('fcTL', Buffer.concat([bounds, timing])))
    const stride = width * 4 + 1
    const pixels = Buffer.alloc(stride * height)
    paint(frame / frameCount, (x, y, r, g, b, a) => {
      x = Math.floor(x)
      y = Math.floor(y)
      if (x < 0 || y < 0 || x >= width || y >= height || a <= 0) return
      const offset = y * stride + x * 4 + 1
      const alpha = Math.min(255, Math.round(a))
      if (alpha < pixels[offset + 3]) return
      pixels.set([r, g, b, alpha], offset)
    })
    const data = zlib.deflateSync(pixels, { level: 9 })
    if (frame === 0) parts.push(chunk('IDAT', data))
    else parts.push(chunk('fdAT', Buffer.concat([integerBytes(sequence++), data])))
  }
  parts.push(chunk('IEND', Buffer.alloc(0)))
  const output = path.join(config, relative)
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.writeFileSync(output, Buffer.concat(parts))
  console.log(relative, frameCount + ' frames', fs.statSync(output).size + ' bytes')
}


const palette = {
  ink: [7, 12, 20],
  copper: [232, 148, 78],
  cyan: [119, 202, 220],
}

// Small square icons baked into the compact title buttons. A custom background hides the vanilla
// ImageButton sprite, so the globe and the accessibility figure are part of the plate itself.
const icons = {
  language: [
    '....#####....',
    '..##..#..##..',
    '.#...#.#...#.',
    '.#..#...#..#.',
    '#############',
    '#...#...#...#',
    '#...#...#...#',
    '#...#...#...#',
    '#############',
    '.#..#...#..#.',
    '.#...#.#...#.',
    '..##..#..##..',
    '....#####....',
  ],
  accessibility: [
    '.....###.....',
    '.....###.....',
    '.............',
    '.###########.',
    '......#......',
    '......#......',
    '.....###.....',
    '.....###.....',
    '.....#.#.....',
    '....##.##....',
    '....#...#....',
    '...##...##...',
    '...#.....#...',
  ],
}

function menuPlate(relative, {primary = false, hovered = false, disabled = false, width = 216, height = 26, icon = null} = {}) {
  const seam = primary ? palette.copper : palette.cyan
  const line = hovered ? seam : primary ? [166, 104, 55] : [65, 91, 110]
  const paint = (time, pixel) => {
    const glow = hovered ? 0.88 + 0.12 * Math.cos(time * Math.PI * 2) : 0
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if ((x < 2 || x >= width - 2) && (y < 2 || y >= height - 2)) continue
        const border = y === 0 || x === 0 || x === width - 1 || y === height - 1
        const edge = y === 1 || x === 1 || x === width - 2 || y === height - 2
        const light = Math.round(11 * (1 - y / height))
        const body = primary ? [68, 39, 29] : [17, 31, 45]
        let color = border ? palette.ink : edge ? line : body.map(v => v + light + Math.round(10 * glow))
        if (icon) {
          const rows = icons[icon], ix = x - Math.floor((width - rows[0].length) / 2), iy = y - Math.floor((height - rows.length) / 2)
          if (rows[iy] && rows[iy][ix] === '#') color = hovered ? seam : [150, 196, 210]
        } else {
          if (x >= 4 && x < 8 && y >= 5 && y < height - 5) color = primary || hovered ? seam : [76, 112, 133]
          if (x >= width - 13 && x < width - 6 && (y === 7 || y === height - 8)) color = hovered ? seam : line
        }
        if (disabled) color = color.map(v => Math.round(17 + v * 0.32))
        pixel(x,y,...color,255)
      }
    }
  }
  writeAnimation(relative, width, height, hovered ? 16 : 1, hovered ? 90 : 0, paint)
}

function scrim(relative, opacity) {
  writeAnimation(relative, 256, 2, 1, 0, (_, pixel) => {
    for (let x = 0; x < 256; x++) {
      const t = Math.max(0, Math.min(1, (x - 124) / 131))
      const alpha = opacity * (1 - t * t * (3 - 2 * t))
      for (let y = 0; y < 2; y++) pixel(x, y, 6, 14, 23, alpha)
    }
  })
}

menuPlate('gtibd-interface/menu-button.png')
menuPlate('gtibd-interface/menu-button-hover.apng', {hovered: true})
menuPlate('gtibd-interface/menu-button-primary.png', {primary: true})
menuPlate('gtibd-interface/menu-button-primary-hover.apng', {primary: true, hovered: true})
menuPlate('gtibd-interface/menu-button-inactive.png', {disabled: true})
for (const icon of Object.keys(icons)) {
  const size = {width: 25, height: 24, icon}
  menuPlate(`gtibd-interface/menu-button-${icon}.png`, size)
  menuPlate(`gtibd-interface/menu-button-${icon}-hover.apng`, {...size, hovered: true})
  menuPlate(`gtibd-interface/menu-button-${icon}-inactive.png`, {...size, disabled: true})
}
scrim('gtibd-interface/menu-scrim.png', 194)
scrim('gtibd-interface/pause-scrim.png', 226)

writeAnimation('gtibd-interface/title-seam.apng', 225, 3, 32, 80, (time, pixel) => {
  const center = time * 290 - 30
  for (let x = 0; x < 225; x++) {
    pixel(x, 1, 122, 158, 172, 108)
    if (x < 25) pixel(x, 1, ...palette.copper, 255)
    const light = Math.max(0, 1 - Math.abs(center - x) / 19) ** 2
    pixel(x, 1, 183, 232, 241, 84 + light * 161)
  }
})

writeAnimation('gtibd-interface/loading-track.png', 256, 12, 1, 0, (_, pixel) => {
  for (let y = 0; y < 12; y++) for (let x = 0; x < 256; x++) {
    const corner = (x < 2 || x > 253) && (y < 2 || y > 9)
    if (corner) continue
    const rim = x === 0 || x === 255 || y === 0 || y === 11
    pixel(x,y,...(rim ? [77, 116, 136] : [8, 17, 28]),255)
  }
})

writeAnimation('gtibd-interface/loading-scan.apng', 256, 4, 40, 65, (time, pixel) => {
  const center = time * 300 - 22
  for (let x = 0; x < 256; x++) {
    if (x % 16 === 0) pixel(x, 0, 101, 142, 159, 170)
    if (x % 8 === 0) pixel(x, 1, 71, 105, 123, 150)
    const intensity = Math.max(0, 1 - Math.abs(center - x) / 25) ** 2
    pixel(x, 2, 112, 194, 208, intensity * 234)
  }
})
