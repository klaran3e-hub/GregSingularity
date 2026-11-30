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
  event.forEachRecipe({}, recipe => {
    total++
    const id = String(recipe.getId())
    seen[id] = true
    if (dumpPattern.test(id)) out[id] = JSON.parse(String(recipe.json))
  })
  JsonIO.write('local/claude/recipes.json', {total: total, recipes: out})
  const missing = mustExist.filter(id => !seen[id])
  const present = mustBeGone.filter(id => seen[id])
  const sticks = Object.keys(seen).filter(id => /^gtceu:shaped\/(pickaxe|shovel|axe|hoe|sword|saw|spade|hammer|screwdriver|file|knife|scythe|mining_hammer|soft_mallet|butchery_knife)_/.test(id))
  console.info('[CLAUDE-QA] recipes: ' + total + ', dumped: ' + Object.keys(out).length)
  console.info('[CLAUDE-QA] missing new recipes: ' + (missing.join(' ') || 'none'))
  console.info('[CLAUDE-QA] removed recipes still present: ' + (present.join(' ') || 'none'))
  console.info('[CLAUDE-QA] stock GT stick tools left: ' + sticks.length + ' ' + sticks.slice(0, 10).join(' '))
  console.info('[CLAUDE-QA] magnetic iron plate: ' + Item.exists('gtceu:magnetic_iron_plate'))
})
ServerEvents.loaded(event => event.server.scheduleInTicks(40, () => event.server.runCommandSilent('stop')))
