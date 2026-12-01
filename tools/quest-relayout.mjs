// Lays out every quest chapter as a left-to-right flow so FTB Quests' own dependency lines stay readable.
//   node tools/quest-relayout.mjs            rewrite quest positions and redundant dependencies
//   node tools/quest-relayout.mjs --check    report crossings and line/quest overlaps, write nothing
//   node tools/quest-relayout.mjs --json F   also write the resulting layout to F (for previews)
// Run it after any script that adds or moves quests.
//
// 1. Redundant dependencies go: when C needs A and B, and B already needs A, C keeps only B. FTB Quests
//    requires every dependency, so the unlock order does not change, but one line less is drawn.
// 2. Each quest sits one column right of its latest dependency in the same chapter (layered layout).
//    Quests that only feed later work move right next to the quest that uses them.
// 3. Rows are ordered to cut crossings (median heuristic over virtual points on long lines), then
//    placed so long lines run straight and nothing overlaps.
// Chapters in KEEP keep their hand-made layout (the shop shelves hide their lines anyway).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SnbtReader } from './snbt.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const chaptersDir = join(root, 'pack/overrides/config/ftbquests/quests/chapters')
const KEEP = new Set(['factory_shop'])
const COLUMN = 2.6   // distance between columns
const ROW = 1.55     // smallest distance between quest centres in a column
const BLOCK_GAP = 3  // space between unconnected parts of a chapter
const args = process.argv.slice(2)
const check = args.includes('--check')
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null

const files = readdirSync(chaptersDir).filter(f => f.endsWith('.snbt')).sort()
const texts = new Map(files.map(f => [f, readFileSync(join(chaptersDir, f), 'utf8')]))
const chapters = files.map(f => ({ file: f, data: new SnbtReader(texts.get(f), f).read() }))

// ---- 1. Transitive reduction over the whole book --------------------------------------------------
const deps = new Map()
for (const { data } of chapters) for (const q of data.quests) deps.set(q.id, q.dependencies ?? [])
const ancestors = new Map()
function ancestorsOf(id, stack = new Set()) {
  if (ancestors.has(id)) return ancestors.get(id)
  if (stack.has(id)) throw new Error('Dependency cycle through quest ' + id)
  stack.add(id)
  const all = new Set()
  for (const d of deps.get(id) ?? []) {
    all.add(d)
    for (const a of ancestorsOf(d, stack)) all.add(a)
  }
  stack.delete(id)
  ancestors.set(id, all)
  return all
}
const reduced = new Map()
for (const [id, ds] of deps) {
  const unique = [...new Set(ds)]
  reduced.set(id, unique.filter(d => !unique.some(o => o !== d && deps.has(o) && ancestorsOf(o).has(d))))
}

// ---- 2-3. Layered layout per chapter ---------------------------------------------------------------
function layoutChapter(quests) {
  // Start from the order of the chapter file, not the current positions, so reruns give the same layout.
  quests.forEach((q, i) => { q.rank = i })
  const ids = new Set(quests.map(q => q.id))
  const byId = new Map(quests.map(q => [q.id, q]))
  const preds = new Map(quests.map(q => [q.id, reduced.get(q.id).filter(d => ids.has(d))]))
  const succs = new Map(quests.map(q => [q.id, []]))
  for (const [id, ps] of preds) for (const p of ps) succs.get(p).push(id)

  // Connected parts, biggest first; quests without any line form a grid at the end.
  const seen = new Set(), parts = [], loose = []
  for (const q of quests) {
    if (seen.has(q.id)) continue
    const part = [], todo = [q.id]
    seen.add(q.id)
    while (todo.length) {
      const id = todo.pop()
      part.push(id)
      for (const n of [...preds.get(id), ...succs.get(id)]) if (!seen.has(n)) { seen.add(n); todo.push(n) }
    }
    if (part.length === 1) loose.push(part[0])
    else parts.push(part)
  }
  parts.sort((a, b) => b.length - a.length)

  const position = new Map(), primary = new Map()
  let top = 0, stats = { crossings: 0 }
  for (const part of parts) {
    const result = layoutPart(part, byId, preds, succs)
    stats.crossings += result.crossings
    for (const [k, v] of result.primary) primary.set(k, v)
    const ys = [...result.pos.values()].map(p => p.y)
    const minY = Math.min(...ys), maxY = Math.max(...ys)
    for (const [id, p] of result.pos) position.set(id, { x: p.x, y: p.y - minY + top })
    top += maxY - minY + BLOCK_GAP
  }
  if (loose.length) {
    const perRow = Math.max(4, Math.min(8, Math.ceil(Math.sqrt(loose.length * 2))))
    loose.forEach((id, i) => position.set(id, { x: (i % perRow) * COLUMN, y: top + Math.floor(i / perRow) * ROW * 1.4 }))
  }
  // Centre the chapter vertically around 0 so it opens in the middle of the screen.
  const ys = [...position.values()].map(p => p.y)
  const mid = (Math.min(...ys) + Math.max(...ys)) / 2
  for (const p of position.values()) p.y -= mid
  return { position, preds, stats, ...lineVisibility(quests, position, preds, primary) }
}

// Which lines FTB Quests draws when nothing is hovered. Main lines always; a side line only when it spans one
// column and passes clear of other quests. Hiding is per quest, so an ugly side line A -> B is hidden with
// hide_dependent_lines on A when A has no main lines of its own, otherwise with hide_dependency_lines on B.
// Hovering a quest still shows every line it has.
function lineVisibility(quests, position, preds, primary) {
  const byId = new Map(quests.map(q => [q.id, q]))
  const clear = (a, b, skip) => {
    for (const q of quests) {
      if (skip.includes(q.id)) continue
      const c = position.get(q.id), pa = position.get(a), pb = position.get(b)
      if (c.x < Math.min(pa.x, pb.x) - 0.01 || c.x > Math.max(pa.x, pb.x) + 0.01) continue
      const dx = pb.x - pa.x, dy = pb.y - pa.y
      const t = Math.max(0, Math.min(1, ((c.x - pa.x) * dx + (c.y - pa.y) * dy) / (dx * dx + dy * dy)))
      if (Math.hypot(c.x - pa.x - t * dx, c.y - pa.y - t * dy) < (q.size ?? 1) * 0.5 + 0.15) return false
    }
    return true
  }
  const mainChildren = new Map()
  for (const [child, parent] of primary) mainChildren.set(parent, (mainChildren.get(parent) ?? 0) + 1)
  const hideDependent = new Set(), hideDependency = new Set()
  const ugly = []
  for (const q of quests) for (const p of preds.get(q.id)) {
    if (primary.get(q.id) === p) continue
    const span = Math.abs(position.get(q.id).x - position.get(p).x)
    if (span <= COLUMN + 0.01 && Math.abs(position.get(q.id).y - position.get(p).y) <= ROW * 3 && clear(p, q.id, [p, q.id])) continue
    ugly.push([p, q.id])
  }
  // Cover every ugly line at the cheaper end. Cost = quests that lose their main line, milestones count triple.
  const weight = id => (byId.get(id).size ?? 1) > 1.2 ? 3 : 1
  const childrenOf = new Map()
  for (const [child, parent] of primary) { if (!childrenOf.has(parent)) childrenOf.set(parent, []); childrenOf.get(parent).push(child) }
  const lost = new Set()
  const costEnd = id => lost.has(id) ? 0 : weight(id)
  for (const [p, q] of ugly.sort((a, b) => (mainChildren.get(a[0]) ?? 0) - (mainChildren.get(b[0]) ?? 0))) {
    if (hideDependent.has(p) || hideDependency.has(q)) continue
    const costP = (childrenOf.get(p) ?? []).reduce((s, c) => s + costEnd(c), 0)
    const costQ = costEnd(q)
    if (costP <= costQ) { hideDependent.add(p); for (const c of childrenOf.get(p) ?? []) lost.add(c) }
    else { hideDependency.add(q); lost.add(q) }
  }
  const visible = new Map(quests.map(q => [q.id,
    hideDependency.has(q.id) ? [] : preds.get(q.id).filter(p => !hideDependent.has(p))]))
  return { hideDependent, hideDependency, visible }
}

function layoutPart(part, byId, preds, succs) {
  const inPart = new Set(part)
  // Longest path from the sources.
  const layer = new Map()
  const depth = id => {
    if (layer.has(id)) return layer.get(id)
    const ps = preds.get(id)
    const value = ps.length ? Math.max(...ps.map(depth)) + 1 : 0
    layer.set(id, value)
    return value
  }
  part.forEach(depth)
  // Starting quests move right next to the first quest that uses them. Quests with dependencies stay put,
  // so their main line keeps a length of one column.
  const order = [...part].sort((a, b) => layer.get(b) - layer.get(a))
  for (let round = 0; round < 3; round++) {
    for (const id of order) {
      const ss = succs.get(id)
      if (!ss.length || preds.get(id).length) continue
      const limit = Math.min(...ss.map(s => layer.get(s))) - 1
      if (limit > layer.get(id)) layer.set(id, limit)
    }
  }
  const sizeOf = id => byId.get(id)?.size ?? 1

  // Each quest hangs off one main dependency: the nearest column, then the parent with fewer children so far.
  // The layout is a tidy tree of these main lines; the other dependencies are drawn only when they stay short.
  const primary = new Map(), children = new Map(part.map(id => [id, 0]))
  for (const id of [...part].sort((a, b) => layer.get(a) - layer.get(b) || byId.get(a).rank - byId.get(b).rank)) {
    const ps = preds.get(id)
    if (!ps.length) continue
    const best = [...ps].sort((a, b) => layer.get(b) - layer.get(a) || children.get(a) - children.get(b)
      || Math.abs(byId.get(a).rank - byId.get(id).rank) - Math.abs(byId.get(b).rank - byId.get(id).rank))[0]
    primary.set(id, best)
    children.set(best, children.get(best) + 1)
  }

  // Virtual points on lines that skip columns, so ordering sees them.
  const nodes = new Map() // id -> {layer, real, up:[], down:[], y0}
  for (const id of part) nodes.set(id, { layer: layer.get(id), real: true, up: [], down: [], y0: byId.get(id).rank })
  let dummyCount = 0
  const chains = []
  for (const id of part) {
    for (const p of primary.has(id) ? [primary.get(id)] : []) {
      let prev = p
      const chain = [p]
      for (let l = layer.get(p) + 1; l < layer.get(id); l++) {
        const d = '~' + dummyCount++
        nodes.set(d, { layer: l, real: false, up: [], down: [], y0: nodes.get(p).y0 })
        nodes.get(prev).down.push(d); nodes.get(d).up.push(prev)
        prev = d
        chain.push(d)
      }
      nodes.get(prev).down.push(id); nodes.get(id).up.push(prev)
      chain.push(id)
      chains.push(chain)
    }
  }
  const layerCount = Math.max(...[...nodes.values()].map(n => n.layer)) + 1
  let layers = Array.from({ length: layerCount }, () => [])
  for (const [id, n] of nodes) layers[n.layer].push(id)
  for (const l of layers) l.sort((a, b) => nodes.get(a).y0 - nodes.get(b).y0)

  const indexOf = new Map()
  const reindex = ls => ls.forEach(l => l.forEach((id, i) => indexOf.set(id, i)))
  const crossingsBetween = (ls, l) => {
    const edges = []
    for (const u of ls[l]) for (const v of nodes.get(u).down) edges.push([indexOf.get(u), indexOf.get(v)])
    let count = 0
    for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
      const [a, b] = edges[i], [c, d] = edges[j]
      if ((a - c) * (b - d) < 0) count++
    }
    return count
  }
  const totalCrossings = ls => { reindex(ls); let s = 0; for (let l = 0; l + 1 < ls.length; l++) s += crossingsBetween(ls, l); return s }
  const median = values => {
    values.sort((a, b) => a - b)
    const m = values.length >> 1
    return values.length % 2 ? values[m] : (values[m - 1] + values[m]) / 2
  }
  let best = layers.map(l => [...l]), bestCount = totalCrossings(layers)
  for (let iter = 0; iter < 28; iter++) {
    const down = iter % 2 === 0
    const range = down ? [...Array(layerCount).keys()].slice(1) : [...Array(layerCount).keys()].reverse().slice(1)
    reindex(layers)
    for (const l of range) {
      const key = new Map()
      for (const id of layers[l]) {
        const ns = down ? nodes.get(id).up : nodes.get(id).down
        key.set(id, ns.length ? median(ns.map(n => indexOf.get(n))) : indexOf.get(id))
      }
      layers[l].sort((a, b) => key.get(a) - key.get(b) || indexOf.get(a) - indexOf.get(b))
      layers[l].forEach((id, i) => indexOf.set(id, i))
    }
    // Swap neighbours while that removes crossings.
    for (let l = 0; l < layerCount; l++) {
      for (let i = 0; i + 1 < layers[l].length; i++) {
        const before = (l > 0 ? crossingsBetween(layers, l - 1) : 0) + (l + 1 < layerCount ? crossingsBetween(layers, l) : 0)
        ;[layers[l][i], layers[l][i + 1]] = [layers[l][i + 1], layers[l][i]]
        reindex([layers[l]])
        const after = (l > 0 ? crossingsBetween(layers, l - 1) : 0) + (l + 1 < layerCount ? crossingsBetween(layers, l) : 0)
        if (after >= before) { [layers[l][i], layers[l][i + 1]] = [layers[l][i + 1], layers[l][i]]; reindex([layers[l]]) }
      }
    }
    const count = totalCrossings(layers)
    if (count < bestCount) { bestCount = count; best = layers.map(l => [...l]) }
  }
  layers = best

  // Vertical placement: pull each point towards its neighbours, keep the order and the spacing.
  const gap = (a, b) => {
    const sa = nodes.get(a).real ? sizeOf(a) : 0.2, sb = nodes.get(b).real ? sizeOf(b) : 0.2
    return Math.max(nodes.get(a).real && nodes.get(b).real ? ROW : ROW * 0.55, (sa + sb) / 2 + 0.45)
  }
  const y = new Map()
  for (const l of layers) { let acc = 0; l.forEach((id, i) => { if (i) acc += gap(l[i - 1], id); y.set(id, acc) }) }
  for (const l of layers) { const shift = (y.get(l[l.length - 1]) ?? 0) / 2; l.forEach(id => y.set(id, y.get(id) - shift)) }
  const weight = (a, b) => (nodes.get(a).real ? 0 : 1) + (nodes.get(b).real ? 0 : 1) ? 4 : 1
  for (let iter = 0; iter < 80; iter++) {
    const range = iter % 2 === 0 ? [...layers.keys()] : [...layers.keys()].reverse()
    for (const l of range) {
      const ids = layers[l]
      const target = [], w = []
      for (const id of ids) {
        const ns = [...nodes.get(id).up, ...nodes.get(id).down]
        if (!ns.length) { target.push(y.get(id)); w.push(0.2); continue }
        let sum = 0, total = 0
        for (const n of ns) { const k = weight(id, n); sum += y.get(n) * k; total += k }
        target.push(sum / total); w.push(total)
      }
      // Isotonic regression with minimum gaps (pool adjacent violators).
      const offset = [0]
      for (let i = 1; i < ids.length; i++) offset.push(offset[i - 1] + gap(ids[i - 1], ids[i]))
      const blocks = []
      for (let i = 0; i < ids.length; i++) {
        blocks.push({ value: target[i] - offset[i], weight: w[i], count: 1 })
        while (blocks.length > 1 && blocks[blocks.length - 2].value > blocks[blocks.length - 1].value) {
          const b = blocks.pop(), a = blocks.pop()
          const weightSum = a.weight + b.weight
          blocks.push({ value: (a.value * a.weight + b.value * b.weight) / weightSum, weight: weightSum, count: a.count + b.count })
        }
      }
      let i = 0
      for (const b of blocks) for (let k = 0; k < b.count; k++, i++) y.set(ids[i], b.value + offset[i])
    }
  }
  const pos = new Map()
  for (const id of part) pos.set(id, { x: layer.get(id) * COLUMN, y: Math.round(y.get(id) * 100) / 100 })
  return { pos, crossings: bestCount, primary }
}

// Lines that run through a quest they do not belong to.
function overlaps(quests, position, preds) {
  const byId = new Map(quests.map(q => [q.id, q]))
  let count = 0
  for (const q of quests) for (const p of preds.get(q.id) ?? []) {
    const a = position.get(p), b = position.get(q.id)
    for (const other of quests) {
      if (other.id === q.id || other.id === p) continue
      const c = position.get(other.id)
      if (c.x <= Math.min(a.x, b.x) || c.x >= Math.max(a.x, b.x)) continue
      const t = ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)
      const px = a.x + t * (b.x - a.x), py = a.y + t * (b.y - a.y)
      if (Math.hypot(c.x - px, c.y - py) < (byId.get(other.id).size ?? 1) * 0.5 + 0.1) count++
    }
  }
  return count
}

// ---- Write back -------------------------------------------------------------------------------------
const fmt = n => String(Math.round(n * 1000) / 1000)
const preview = {}
let changedFiles = 0
for (const { file, data } of chapters) {
  const key = data.filename
  let text = texts.get(file)
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  text = text.replace(/\r\n/g, '\n')
  // Dependencies are reduced in every chapter, layouts only outside KEEP.
  const layout = KEEP.has(key) ? null : layoutChapter(data.quests)
  const lines = text.split('\n')
  let current = null
  for (let i = 0; i < lines.length; i++) {
    const idMatch = lines[i].match(/^ {6}id: "([0-9A-F]{16})",?$/)
    if (idMatch && deps.has(idMatch[1])) { current = idMatch[1]; continue }
    if (/^ {4}\},?$/.test(lines[i])) { current = null; continue }
    if (!current) continue
    const comma = lines[i].endsWith(',') ? ',' : ''
    if (layout && /^ {6}x: /.test(lines[i])) lines[i] = '      x: ' + fmt(layout.position.get(current).x) + comma
    else if (layout && /^ {6}y: /.test(lines[i])) {
      lines[i] = '      y: ' + fmt(layout.position.get(current).y) + comma
      // Line flags follow the position, so a rerun finds and replaces them.
      const flags = []
      if (layout.hideDependency.has(current)) flags.push('      hide_dependency_lines: true' + comma)
      if (layout.hideDependent.has(current)) flags.push('      hide_dependent_lines: true' + comma)
      lines.splice(i + 1, 0, ...flags)
      i += flags.length
    } else if (/^ {6}dependencies: \[.*\],?$/.test(lines[i])) {
      lines[i] = '      dependencies: [' + reduced.get(current).map(d => '"' + d + '"').join(', ') + ']' + comma
    } else if (layout && /^ {6}hide_dependen(cy|t)_lines: /.test(lines[i])) {
      lines.splice(i--, 1) // replaced by the flags written after y
    }
  }
  text = lines.join('\n')
  if (!KEEP.has(key)) {
    text = text.replace(/^ {2}default_hide_dependency_lines: (true|false)/m, '  default_hide_dependency_lines: false')
    // The pre-drawn background webs no longer match the quests; FTB Quests draws the real lines.
    text = text.replace(/^ {2}images: \[\n[\s\S]*?\n {2}\](,?)$/m, (all, comma) => all.includes('quests/web/') ? '  images: []' + comma : all)
  }
  const before = texts.get(file).replace(/\r\n/g, '\n')
  const removed = data.quests.reduce((s, q) => s + (q.dependencies?.length ?? 0) - reduced.get(q.id).length, 0)
  if (layout) {
    const overlap = overlaps(data.quests, layout.position, layout.visible)
    const shown = [...layout.visible.values()].reduce((n, v) => n + v.length, 0)
    const total = [...layout.preds.values()].reduce((n, v) => n + v.length, 0)
    const floating = data.quests.filter(q => layout.preds.get(q.id).length && !layout.visible.get(q.id).length).length
    console.log(key.padEnd(22), 'quests', String(data.quests.length).padStart(3), 'deps removed', String(removed).padStart(3),
      'lines shown', shown + '/' + total, 'overlaps', overlap, 'quests without a shown line', floating)
    preview[key] = data.quests.map(q => ({ id: q.id, x: layout.position.get(q.id).x, y: layout.position.get(q.id).y,
      size: q.size ?? 1, deps: layout.visible.get(q.id), hidden: layout.preds.get(q.id).filter(p => !layout.visible.get(q.id).includes(p)) }))
  } else {
    console.log(key.padEnd(22), 'quests', String(data.quests.length).padStart(3), 'deps removed', String(removed).padStart(3), 'layout kept')
  }
  if (text !== before) {
    changedFiles++
    if (!check) writeFileSync(join(chaptersDir, file), text.replace(/\n/g, eol))
  }
}
// The written files must parse and keep every quest.
if (!check) for (const { file, data } of chapters) {
  const again = new SnbtReader(readFileSync(join(chaptersDir, file), 'utf8'), file).read()
  if (again.quests.length !== data.quests.length) throw new Error('Quest count changed in ' + file)
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(preview))
console.log((check ? 'would change ' : 'changed ') + changedFiles + ' chapter files')
