// Build the Ponder lang files from the PonderJS scene scripts.
//
//   node tools/build-ponder-lang.mjs          write en_us.json and ru_ru.json
//   node tools/build-ponder-lang.mjs --check  validate only
//
// Scene scripts write every title and caption as tr('English', 'Русский'), where
//   const tr = global.gsPonderText || ((en, ru) => en)
// In game the English text is the PonderJS default, which PonderJS stores under
// kubejs.ponder.<scene>.header and kubejs.ponder.<scene>.text_<n>. This tool runs each script twice
// against a stub Ponder API, once per language, and records the same keys in call order, so the
// Russian file always lines up with the English one, including scenes built in loops.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const kubejs = join(root, 'pack/overrides/kubejs')
const scripts = readdirSync(join(kubejs, 'client_scripts')).filter(name => /^ponder_.*\.js$/.test(name)).sort()
const check = process.argv.includes('--check')
const only = process.argv.find(arg => arg.startsWith('--file='))?.slice(7)

// Registry renames applied by global.gsRegistryId in game.
const renames = new Map(readFileSync(join(root, 'addons/gtibd-core/resources/gregsingularity-registry.tsv'), 'utf8')
  .split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => line.split('\t')).filter(row => row.length >= 3)
  .map(([, from, to]) => [from, to]))

// Anything the scripts call that is not about text: chainable, callable, printable.
function stub() {
  const target = function () {}
  const proxy = new Proxy(target, {
    get: (_, key) => key === Symbol.toPrimitive ? () => '' : key === 'toString' ? () => '' : key === 'then' ? undefined : proxy,
    apply: () => proxy,
    construct: () => proxy
  })
  return proxy
}

// KubeJS's Rhino keeps the first value of a const declared in a for/while loop body (tested against
// rhino-forge 2001.2.3: `for (let i...) { const a = i }` never sees a change) and under KubeJS it can
// throw "redeclaration of var". let and callbacks such as forEach behave normally.
// --fix rewrites those consts to let.
function loopBodies(source) {
  const code = source.replace(/\/\/.*$/gm, m => ' '.repeat(m.length))
    .replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, m => '"' + ' '.repeat(m.length - 2) + '"')
  const bodies = []
  for (const match of code.matchAll(/\b(for|while)\s*\(/g)) {
    let i = match.index + match[0].length, depth = 1
    while (i < code.length && depth) { if (code[i] === '(') depth++; else if (code[i] === ')') depth--; i++ }
    while (/\s/.test(code[i])) i++
    if (code[i] !== '{') continue
    let end = i + 1; depth = 1
    while (end < code.length && depth) { if (code[end] === '{') depth++; else if (code[end] === '}') depth--; end++ }
    bodies.push([i + 1, end - 1, match[1], match.index])
  }
  return { code, bodies }
}

function rhinoLint(file, source, errors) {
  const { code, bodies } = loopBodies(source)
  for (const [start, end, kind, at] of bodies) {
    if (/\bconst\s+[\w{[]/.test(code.slice(start, end))) {
      errors.push(file + ':' + source.slice(0, at).split('\n').length + ': const inside a ' + kind +
        ' loop body keeps its first value in Rhino; use let (node tools/build-ponder-lang.mjs --fix)')
    }
  }
}

function rhinoFix(file) {
  const path = join(kubejs, 'client_scripts', file)
  const source = readFileSync(path, 'utf8')
  const { code, bodies } = loopBodies(source)
  const marks = new Set()
  for (const [start, end] of bodies) {
    for (const match of code.slice(start, end).matchAll(/\bconst(?=\s+[\w{[])/g)) marks.add(start + match.index)
  }
  if (!marks.size) return 0
  let out = ''
  for (let i = 0; i < source.length; i++) {
    if (marks.has(i)) { out += 'let'; i += 4 } else out += source[i]
  }
  writeFileSync(path, out)
  return marks.size
}
if (process.argv.includes('--fix')) {
  for (const file of scripts) {
    const fixed = rhinoFix(file)
    if (fixed) console.log(file + ': ' + fixed + ' loop const -> let')
  }
}

function run(language, errors) {
  const entries = new Map()
  const record = (key, value, file) => {
    if (typeof value !== 'string' || !value.trim()) errors.push(file + ': empty or computed text for ' + key)
    if (entries.has(key)) errors.push(file + ': duplicate key ' + key)
    entries.set(key, String(value))
  }
  const global = {
    gsPonderText: (en, ru) => {
      if (typeof en !== 'string' || typeof ru !== 'string') errors.push('tr() needs two strings, got ' + typeof en + ', ' + typeof ru)
      return language === 'ru' ? ru : en
    },
    gsRegistryId: id => renames.get(String(id)) ?? String(id),
    gsItemId: path => renames.get('kubejs:' + path) ?? 'kubejs:' + path
  }
  const base = { global, console, Math, JSON, Object, Array, String, Number, Platform: { isLoaded: () => true } }
  const startup = vm.createContext({ ...base, StartupEvents: stub(), GTCEuStartupEvents: stub(), Java: stub(), Item: stub() })
  vm.runInContext(readFileSync(join(kubejs, 'startup_scripts/planetary_deposits.js'), 'utf8'), startup)

  for (const file of scripts) {
    if (only && file !== only) continue
    if (language === 'en') rhinoLint(file, readFileSync(join(kubejs, 'client_scripts', file), 'utf8'), errors)
    let current = null
    let count = 0
    const scene = new Proxy(stub(), {
      get: (target, key) => key === 'text'
        ? (duration, text) => { record('kubejs.ponder.' + current + '.text_' + (++count), text, file); return stub() }
        : stub()
    })
    const builder = {
      scene(id, title, build) {
        current = id
        count = 0
        record('kubejs.ponder.' + id + '.header', title, file)
        build(scene, stub())
        return builder
      },
      tag: () => builder
    }
    const context = vm.createContext({
      ...base, Ponder: { registry: callback => callback({ create: () => builder }), tags: stub() },
      Facing: stub(), PonderPointing: stub(), PonderPalette: stub(), Item: stub(), Fluid: stub(), Text: stub(),
      Direction: stub(), Java: stub(), Blocks: stub(), Block: stub(), BlockPos: stub(), Utils: stub(), Color: stub(),
      NBT: stub(), Vec3d: stub(), AABB: stub(), Client: stub()
    })
    try {
      vm.runInContext(readFileSync(join(kubejs, 'client_scripts', file), 'utf8'), context, { filename: file })
    } catch (error) {
      errors.push(file + ': ' + error.message)
    }
  }
  return entries
}

const errors = []
const english = run('en', errors)
const russian = run('ru', errors)
for (const [key, en] of english) {
  const ru = russian.get(key)
  if (ru === undefined) { errors.push('No Russian text for ' + key); continue }
  if (en === ru && /[а-яё]/i.test(en)) errors.push('English text is Russian for ' + key + ': ' + en)
  if (en === ru && !/[а-яё]/i.test(ru) && /[a-z]{4}/i.test(ru)) errors.push('Russian text is English for ' + key + ': ' + ru)
  for (const [lang, text] of [['en', en], ['ru', ru]]) {
    if (text.includes('—')) errors.push('Long dash in ' + lang + ' ' + key)
    if (text.length > 220) errors.push('Caption over 220 characters in ' + lang + ' ' + key)
  }
}
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
const sorted = map => Object.fromEntries([...map].sort(([a], [b]) => a.localeCompare(b)))
console.log('scenes', [...english.keys()].filter(key => key.endsWith('.header')).length, 'texts', english.size)
if (!check && !only) {
  const output = join(kubejs, 'assets/gregsingularity_ponder/lang')
  mkdirSync(output, { recursive: true })
  writeFileSync(join(output, 'en_us.json'), JSON.stringify(sorted(english), null, 2) + '\n')
  writeFileSync(join(output, 'ru_ru.json'), JSON.stringify(sorted(russian), null, 2) + '\n')
}
