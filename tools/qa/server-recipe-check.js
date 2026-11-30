// QA only, never ship: copy into a test server's kubejs/server_scripts. It dumps GT tool recipe JSON for
// tools/build-progression-data.mjs, checks the progression fixes and stops the server.
const dumpPattern = /^gtceu:shaped\/((pickaxe|shovel|axe|hoe|sword|saw|spade|hammer|screwdriver|file|knife|scythe|mining_hammer|soft_mallet|butchery_knife|wrench|wire_cutter|plunger|mortar)_|(lv|mv|hv|ev|iv)_harvester$)/
const mustExist = [
  'gregsingularity:tools/pickaxe_steel', 'gregsingularity:tools/axe_iron', 'gregsingularity:tools/file_titanium',
  'gregsingularity:tools/soft_mallet_rubber', 'gregsingularity:tools/saw_neutronium', 'zero_shift:iron_pickaxe',
  'sophisticatedbackpacks:compacting_upgrade', 'sophisticatedbackpacks:auto_smelting_upgrade', 'sophisticatedbackpacks:upgrade_base',
  'computercraft:monitor_normal', 'computercraft:wireless_modem_advanced', 'computercraft:turtle_normal',
  'ironchest:chests/diamond_crystal_chest', 'megacells:cells/mega_item_cell_housing',
  'gtibdcrops:shaped/crop_stick', 'gtibdcrops:shaped/empty_mug', 'gtceu:assembler/neutron_accelerator_ev',
  'zero_shift:assembler/addons/gtse/lv_harvester'
]
const mustBeGone = [
  'gtceu:shaped/pickaxe_steel', 'gtceu:shaped/axe_iron', 'gtceu:shaped/file_titanium', 'gtceu:shaped/lv_harvester',
  'computercraft:turtle_advanced_upgrade', 'computercraft:pocket_computer_advanced_upgrade',
  'gtibdcrops:shaped/plant_ball_1', 'gtceu:smelting/smelt_diamond_ore_to_ingot', 'gtceu:blasting/smelt_deepslate_emerald_ore_to_ingot',
  'zero_shift:masonry/fired_glass', 'gtceu:assembler/t1_chip'
]
ServerEvents.recipes(event => {
  const out = {}
  const seen = {}
  let total = 0
  let kubejsTyped = 0
  event.forEachRecipe({}, recipe => {
    total++
    if (String(recipe.getType()).startsWith('kubejs:')) kubejsTyped++
    const id = String(recipe.getId())
    seen[id] = true
    if (dumpPattern.test(id)) out[id] = JSON.parse(String(recipe.json))
  })
  JsonIO.write('local/claude/recipes.json', {total: total, recipes: out})
  const missing = mustExist.filter(id => !seen[id])
  const present = mustBeGone.filter(id => seen[id])
  const sticks = Object.keys(seen).filter(id => /^gtceu:shaped\/(pickaxe|shovel|axe|hoe|sword|saw|spade|hammer|screwdriver|file|knife|scythe|mining_hammer|soft_mallet|butchery_knife)_/.test(id))
  console.info('[CLAUDE-QA] recipes: ' + total + ', dumped: ' + Object.keys(out).length + ', KubeJS-typed: ' + kubejsTyped)
  console.info('[CLAUDE-QA] missing new recipes: ' + (missing.join(' ') || 'none'))
  console.info('[CLAUDE-QA] removed recipes still present: ' + (present.join(' ') || 'none'))
  console.info('[CLAUDE-QA] stock GT stick tools left: ' + sticks.length + ' ' + sticks.slice(0, 10).join(' '))
  console.info('[CLAUDE-QA] magnetic iron plate: ' + Item.exists('gtceu:magnetic_iron_plate'))
})
// Tool wear: build a grid in memory and ask each recipe what stays in the grid.
function checkRemainders(server) {
  const NonNullList = Java.loadClass('net.minecraft.core.NonNullList')
  const ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  const Grid = Java.loadClass('net.minecraft.world.inventory.TransientCraftingContainer')
  const cases = [
    ['zero_shift:carve_peg', ['minecraft:stick', 'gtceu:iron_knife']],
    ['zero_shift:fieldwork/mull_rough_flour', ['gtceu:gregsingularity_coarse_flour', 'gtceu:gregsingularity_clay_water_bucket']]
  ]
  cases.forEach(testCase => {
    const id = testCase[0], inputs = testCase[1]
    const found = server.recipeManager.byKey(id).orElse(null)
    if (found == null) { console.info('[CLAUDE-QA] wear ' + id + ': recipe missing'); return }
    const items = NonNullList.withSize(9, ItemStack.EMPTY)
    inputs.forEach((input, slot) => items.set(slot, Item.of(input)))
    const left = found.getRemainingItems(new Grid(null, 3, 3, items))
    const shown = inputs.map((input, slot) => left.get(slot)).map(stack =>
      stack.isEmpty() ? 'empty' : stack.id + (stack.isDamageableItem() ? ' damage ' + stack.damageValue + '/' + stack.maxDamage : ''))
    console.info('[CLAUDE-QA] wear ' + id + ' (' + found.serializer.class.simpleName + '): ' + shown.join(', '))
  })
}
ServerEvents.loaded(event => {
  try { checkRemainders(event.server) } catch (error) { console.error('[CLAUDE-QA] wear check failed: ' + error) }
  event.server.scheduleInTicks(40, () => event.server.runCommandSilent('stop'))
})
