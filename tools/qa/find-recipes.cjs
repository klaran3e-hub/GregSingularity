// Look up recipes in the shipped catalog with the automation overlay applied.
//   node tools/qa/find-recipes.cjs <regex on id or output item> [more regexes]
// Prints machine, duration (ticks), EU/t, inputs and outputs, so Ponder captions use real numbers.
const zlib = require('zlib'), fs = require('fs'), path = require('path')
const root = path.join(__dirname, '../..')
const catalog = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'addons/gtibd-core/resources/gtibd-recipes.json.gz'))))
const { automationRecipes } = require(path.join(root, 'addons/gtibd-core/recipes/automation-recipes.cjs'))
const overlay = automationRecipes(structuredClone(catalog))
const recipes = { ...catalog.add, ...overlay.add }
for (const id of overlay.remove) delete recipes[id]
const name = ingredient => ingredient.item ?? (ingredient.tag ? '#' + ingredient.tag : ingredient.type === 'gtceu:circuit' ? 'circuit ' + ingredient.configuration : JSON.stringify(ingredient))
function describe(recipe) {
  if (recipe.inputs || recipe.outputs) {
    const side = io => [
      ...(io?.item ?? []).map(entry => (entry.content.count ?? 1) + 'x ' + name(entry.content.ingredient ?? entry.content) + (entry.chance === 0 ? ' (not consumed)' : entry.chance && entry.chance < 10000 ? ' (' + entry.chance / 100 + '%)' : '')),
      ...(io?.fluid ?? []).map(entry => entry.content.amount + ' mB ' + entry.content.value.map(value => value.fluid ?? '#' + value.tag).join('/'))
    ].join(', ')
    const eu = recipe.tickInputs?.eu?.[0]?.content ?? recipe.tickOutputs?.eu?.[0]?.content
    return recipe.type + ' | ' + recipe.duration + ' t | ' + (eu ?? 0) + ' EU/t | in: ' + side(recipe.inputs) + ' | out: ' + side(recipe.outputs)
  }
  const grid = recipe.pattern ? recipe.pattern.join('/') + ' ' + Object.entries(recipe.key).map(([k, v]) => k + '=' + (Array.isArray(v) ? v.map(name).join('|') : name(v))).join(' ')
    : (recipe.ingredients ?? [recipe.ingredient]).filter(Boolean).map(v => Array.isArray(v) ? v.map(name).join('|') : name(v)).join(', ')
  const result = typeof recipe.result === 'string' ? recipe.result : (recipe.result?.count ?? 1) + 'x ' + recipe.result?.item
  return recipe.type + (recipe.cookingtime ? ' | ' + recipe.cookingtime + ' t' : '') + ' | ' + grid + ' => ' + result
}
const patterns = process.argv.slice(2).map(text => new RegExp(text))
for (const [id, recipe] of Object.entries(recipes)) {
  const text = id + ' ' + JSON.stringify(recipe.outputs ?? recipe.result ?? '')
  if (patterns.some(pattern => pattern.test(text))) console.log(id + '\n  ' + describe(recipe))
}
