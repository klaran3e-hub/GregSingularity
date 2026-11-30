// Collect the stock recipes that recipes/progression-fixes.cjs rewrites.
//
//   node tools/build-progression-data.mjs <mods dir> <recipe graph .jsonl.gz> <runtime dump .json>
//
// The mods directory supplies the JSON shipped inside mod JARs. The recipe graph (one JSON line per
// loaded recipe) lists generated GregTech ids such as ore smelting. The runtime dump holds the exact
// JSON of generated GregTech tool recipes, including the tool NBT. It is written by a QA server
// script that calls event.forEachRecipe and JsonIO.write('local/claude/recipes.json', ...).
// The output is committed so the Core build does not depend on a local game profile.
import { gunzipSync, inflateRawSync } from 'node:zlib'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const [modsDir, graphPath, dumpPath] = process.argv.slice(2)
if (!dumpPath) throw Error('Usage: node tools/build-progression-data.mjs <mods dir> <recipe graph> <runtime dump>')

function readZip(file) {
  const data = readFileSync(file)
  let end = data.length - 22
  while (end >= 0 && data.readUInt32LE(end) !== 0x06054b50) end--
  if (end < 0) throw Error('No central directory in ' + file)
  const count = data.readUInt16LE(end + 10)
  let offset = data.readUInt32LE(end + 16)
  const entries = new Map()
  for (let i = 0; i < count; i++) {
    const method = data.readUInt16LE(offset + 10)
    const size = data.readUInt32LE(offset + 20)
    const nameLength = data.readUInt16LE(offset + 28)
    const extra = data.readUInt16LE(offset + 30)
    const comment = data.readUInt16LE(offset + 32)
    const local = data.readUInt32LE(offset + 42)
    const name = data.toString('utf8', offset + 46, offset + 46 + nameLength)
    entries.set(name, () => {
      const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28)
      const raw = data.subarray(start, start + size)
      return method === 0 ? raw : inflateRawSync(raw)
    })
    offset += 46 + nameLength + extra + comment
  }
  return entries
}

function jar(prefix) {
  const matches = readdirSync(modsDir).filter(name => name.startsWith(prefix) && name.endsWith('.jar'))
  if (matches.length !== 1) throw Error('Expected one ' + prefix + ' JAR, found ' + matches.length)
  return readZip(join(modsDir, matches[0]))
}

// Recipes are stored by id; the JAR path data/<ns>/recipes/<path>.json maps to <ns>:<path>.
const stock = {}
function take(entries, namespace, filter) {
  const prefix = 'data/' + namespace + '/recipes/'
  for (const [name, read] of entries) {
    if (!name.startsWith(prefix) || !name.endsWith('.json')) continue
    const path = name.slice(prefix.length, -5)
    if (filter(path)) stock[namespace + ':' + path] = JSON.parse(read().toString('utf8'))
  }
}

take(jar('sophisticatedbackpacks-'), 'sophisticatedbackpacks', path =>
  /upgrade|downgrade|conversion/.test(path))
const computerParts = new Set(['monitor_normal', 'disk_drive', 'printer', 'speaker', 'redstone_relay',
  'wireless_modem_normal', 'wireless_modem_advanced', 'pocket_computer_normal', 'pocket_computer_advanced',
  'turtle_normal', 'turtle_advanced', 'computer_normal', 'computer_advanced'])
take(jar('cc-tweaked-'), 'computercraft', path => computerParts.has(path))
take(jar('ironchest-'), 'ironchest', path =>
  /^(chests\/diamond_(crystal|obsidian)_chest|upgrades\/diamond_to_(crystal|obsidian)_chest_upgrade)$/.test(path))
take(jar('megacells-'), 'megacells', path => /^cells\/(mega_(item|fluid)_cell_housing|standard\/)/.test(path))
take(jar('GregCrops-'), 'gtibdcrops', path => /^shaped\/(crop_stick|empty_mug)$/.test(path))

const graph = gunzipSync(readFileSync(graphPath)).toString('utf8').split('\n').filter(Boolean).map(line => JSON.parse(line))
const outputs = recipe => (recipe.output ?? []).flatMap(slot => slot[0])
const inputs = recipe => (recipe.input ?? []).flatMap(slot => slot[0])

// Furnace and blast furnace shortcuts from gem ore blocks straight to the gem.
const gemSmelts = graph.filter(recipe => /^minecraft:(smelting|blasting)$/.test(recipe.type) &&
  outputs(recipe).some(item => /^minecraft:(diamond|emerald|lapis_lazuli|quartz|amethyst_shard)$/.test(item)) &&
  inputs(recipe).some(item => /ore/.test(item))).map(recipe => recipe.id).sort()

// GT-- heavy ingots have no source, so the heavy plates and chips built from them are unreachable.
const heavyChain = graph.filter(recipe => /^gtnn:(heavy_|t[1-4]_chip)/.test(outputs(recipe)[0] ?? ''))
  .map(recipe => recipe.id).sort()

const plantBalls = graph.filter(recipe => recipe.id.startsWith('gtibdcrops:shaped/plant_ball_')).map(recipe => recipe.id).sort()

const dump = JSON.parse(readFileSync(dumpPath, 'utf8'))
const gtTools = Object.fromEntries(Object.entries(dump.recipes)
  .filter(([id, recipe]) => !/_harvester$/.test(id) && JSON.stringify(recipe.key ?? {}).includes('"minecraft:stick"'))
  .sort(([a], [b]) => a.localeCompare(b)))
const harvesters = Object.keys(dump.recipes).filter(id => /_harvester$/.test(id)).sort()

const output = join(root, 'addons/gtibd-core/recipes/progression-data.json')
writeFileSync(output, JSON.stringify({ stock, gtTools, gemSmelts, heavyChain, plantBalls, harvesters }, null, 1) + '\n')
console.log('stock', Object.keys(stock).length, 'gtTools', Object.keys(gtTools).length, 'gemSmelts', gemSmelts.length,
  'heavyChain', heavyChain.length, 'plantBalls', plantBalls.length, 'harvesters', harvesters.length)
