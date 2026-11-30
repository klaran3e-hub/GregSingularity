// Apply the token economy rules from quest-factory-shop.mjs to the shipped FTB Quests files
// without rebuilding the whole book:
// - quests in early side chapters pay sideChapterBase instead of otherChapterBase tokens;
// - an industrial shop offer depends on the quest in which the player obtains that item first.
//   node tools/rebalance-quest-economy.mjs
// The script is idempotent: it rewrites only values that still follow the old rules.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { factoryToken, sideChapters, sideChapterBase, otherChapterBase, industrialProducts } from './quest-factory-shop.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const chaptersDir = join(root, 'pack/overrides/config/ftbquests/quests/chapters')
const read = name => readFileSync(join(chaptersDir, name + '.snbt'), 'utf8')

// Quest blocks start with an id line followed by the title; tasks list their items inline or on lines.
function quests(text) {
  const result = []
  const pattern = /\n {4}\{\n {6}id: "([0-9A-F]{16})"([\s\S]*?)\n {4}\}/g
  for (const match of text.matchAll(pattern)) result.push({ id: match[1], body: match[2], start: match.index, end: match.index + match[0].length })
  return result
}

const taskItems = body => {
  const tasks = /tasks: \[([\s\S]*?)\]\s*,?\s*\n {6}(rewards|\w+):/.exec(body)?.[1] ?? /tasks: \[(.*)\]/.exec(body)?.[1] ?? ''
  return [...tasks.matchAll(/item: "([^"]+)"/g)].map(match => match[1])
}

let rewardChanges = 0
const drop = otherChapterBase - sideChapterBase
for (const chapter of sideChapters) {
  const text = read(chapter)
  const tokenReward = new RegExp('(item: "' + factoryToken + '",\\s*count: )(\\d+)', 'g')
  const updated = text.replace(/rewards: \[[\s\S]*?\n {6}\]|rewards: \[[^\n]*\]/g, block => block.replace(tokenReward, (all, head, count) => {
    const value = Number(count)
    if (value < otherChapterBase) return all
    rewardChanges++
    return head + Math.max(sideChapterBase, value - drop)
  }))
  writeFileSync(join(chaptersDir, chapter + '.snbt'), updated)
}

let shop = read('factory_shop')
let dependencyChanges = 0
for (const { chapter, id } of industrialProducts.values()) {
  const anchor = quests(read(chapter)).find(quest => taskItems(quest.body).includes(id))
  if (!anchor) continue
  const offer = quests(shop).find(quest => new RegExp('icon: "' + id + '"').test(quest.body) &&
    new RegExp('rewards: \\[\\{type: "item", item: "' + id + '"').test(quest.body))
  if (!offer) throw Error('No shop offer for ' + id)
  if (offer.body.includes('"' + anchor.id + '"')) continue
  const body = offer.body.replace(/dependencies: \[([^\]]*)\]/, (all, list) => 'dependencies: [' + list + ', "' + anchor.id + '"]')
  if (body === offer.body) throw Error('No dependency list in shop offer for ' + id)
  shop = shop.slice(0, offer.start) + shop.slice(offer.start, offer.end).replace(offer.body, body) + shop.slice(offer.end)
  dependencyChanges++
}
writeFileSync(join(chaptersDir, 'factory_shop.snbt'), shop)
console.log('side chapter rewards lowered:', rewardChanges, 'shop offers gated on first build:', dependencyChanges)
