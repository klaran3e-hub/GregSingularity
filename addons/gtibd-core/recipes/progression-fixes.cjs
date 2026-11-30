// Progression fixes over the native catalog: every stock recipe that skipped the workshop or the
// voltage tiers is rebuilt from the parts of its era or disabled. The stock JSON comes from
// progression-data.json (tools/build-progression-data.mjs), so patterns and special recipe types
// such as NBT-preserving upgrades stay intact.
const data = require('./progression-data.json');

const gs = name => 'gtceu:gregsingularity_' + name;
const item = id => ({item: id});
const tag = id => ({tag: id});

// ---------------------------------------------------------------- GregTech hand tools

// Where a tool head is made of a material, its shaft and fastening come from the same era.
const TOOL_ERAS = {
  workshop: ['iron', 'wrought_iron', 'bronze', 'steel', 'invar', 'cobalt_brass', 'rose_gold', 'sterling_silver',
    'damascus_steel', 'diamond', 'rubber'],
  // Aluminium and stainless parts are fastened with screws of the head material.
  screwed: ['aluminium', 'red_steel', 'blue_steel', 'stainless_steel', 'polyethylene', 'silicone_rubber',
    'styrene_butadiene_rubber', 'polytetrafluoroethylene'],
  // From titanium on the shaft is a rod of the head material.
  rodded: ['titanium', 'vanadium_steel', 'ultimet', 'tungsten_steel', 'tungsten_carbide', 'hsse', 'naquadah_alloy',
    'duranium', 'neutronium', 'polybenzimidazole']
};
const TOOL_TYPES = ['butchery_knife', 'mining_hammer', 'soft_mallet', 'wire_cutter', 'pickaxe', 'shovel', 'axe', 'hoe',
  'sword', 'saw', 'spade', 'hammer', 'screwdriver', 'file', 'knife', 'scythe', 'wrench', 'plunger', 'mortar'];
// Plastics have no screws or rods of their own.
const PLASTIC_FASTENER = {screwed: 'steel', rodded: 'titanium'};
const PLASTICS = new Set(['rubber', 'polyethylene', 'silicone_rubber', 'styrene_butadiene_rubber',
  'polytetrafluoroethylene', 'polybenzimidazole']);

function toolEra(material) {
  for (const [era, materials] of Object.entries(TOOL_ERAS)) {
    if (materials.includes(material)) return era;
  }
  throw Error('No tool era for ' + material);
}

function parseToolId(id) {
  const name = id.slice('gtceu:shaped/'.length);
  const type = TOOL_TYPES.find(candidate => name.startsWith(candidate + '_'));
  if (!type) throw Error('Unknown GregTech tool recipe ' + id);
  return {type, material: name.slice(type.length + 1)};
}

function toolParts(material) {
  const era = toolEra(material);
  if (era === 'workshop') return {handle: item(gs('tool_handle')), fastener: item(gs('tool_binding'))};
  const metal = PLASTICS.has(material) ? PLASTIC_FASTENER[era] : material;
  return {
    handle: era === 'rodded' ? item('gtceu:' + metal + '_rod') : item(gs('tool_handle')),
    fastener: item('gtceu:' + metal + '_screw')
  };
}

// The first stick becomes the handle. A second stick, or else the first free cell, takes the fastener.
function rebuildToolGrid(recipe, parts) {
  const stick = Object.entries(recipe.key).find(([, value]) => value.item === 'minecraft:stick')?.[0];
  if (!stick) throw Error('Tool recipe without a stick');
  const HANDLE = '1', FASTENER = '2';
  if (recipe.key[HANDLE] || recipe.key[FASTENER]) throw Error('Tool key collision');
  let rows = recipe.pattern.map(row => [...row]);
  const width = Math.max(...rows.map(row => row.length));
  rows = rows.map(row => [...row, ...Array(width - row.length).fill(' ')]);
  let handled = null, fastened = false;
  for (const [y, row] of rows.entries()) {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== stick) continue;
      if (!handled) { row[x] = HANDLE; handled = [x, y]; }
      else if (!fastened) { row[x] = FASTENER; fastened = true; }
      else row[x] = ' ';
    }
  }
  if (!fastened) {
    // The binding wraps the shaft, so it takes the free cell closest to the handle.
    if (rows.every(row => !row.includes(' '))) {
      if (rows[0].length < 3) rows.forEach(row => row.push(' '));
      else if (rows.length < 3) rows.push(Array(rows[0].length).fill(' '));
    }
    let best = null;
    for (const [y, row] of rows.entries()) {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== ' ') continue;
        const distance = Math.abs(x - handled[0]) + Math.abs(y - handled[1]);
        if (!best || distance < best[0]) best = [distance, x, y];
      }
    }
    if (best) { rows[best[2]][best[1]] = FASTENER; fastened = true; }
  }
  const key = {...recipe.key, [HANDLE]: parts.handle};
  delete key[stick];
  if (fastened) key[FASTENER] = parts.fastener;
  return {...recipe, pattern: rows.map(row => row.join('')), key};
}

function rebuildGregTechTools(catalog, add, remove) {
  // Core already has its own grid for some outputs (iron pickaxe, copper tools).
  const covered = new Set();
  for (const [id, recipe] of Object.entries({...catalog.add, ...add})) {
    if (/^(zero_shift|gregsingularity):/.test(id) && recipe.result?.item) covered.add(recipe.result.item);
  }
  for (const [id, recipe] of Object.entries(data.gtTools)) {
    const {type, material} = parseToolId(id);
    remove.push(id);
    if (covered.has(recipe.result.item)) continue;
    add['gregsingularity:tools/' + type + '_' + material] = rebuildToolGrid(recipe, toolParts(material));
  }
}

// ---------------------------------------------------------------- Substitution helpers

const ingredientKey = value => value.tag ? 'tag:' + value.tag : value.item ? 'item:' + value.item : null;

function substitute(recipe, substitutions) {
  const copy = structuredClone(recipe);
  let changed = false;
  const swap = value => {
    if (Array.isArray(value)) return value.map(swap);
    const replacement = substitutions[ingredientKey(value)];
    if (!replacement) return value;
    changed = true;
    return structuredClone(replacement);
  };
  if (copy.key) for (const symbol of Object.keys(copy.key)) copy.key[symbol] = swap(copy.key[symbol]);
  if (copy.ingredients) copy.ingredients = copy.ingredients.map(swap);
  return changed ? copy : null;
}

function stock(id) {
  const recipe = data.stock[id];
  if (!recipe) throw Error('Missing stock recipe ' + id);
  return recipe;
}

const both = (ids, value) => Object.fromEntries(ids.map(id => [id, value]));

// Storage blocks that stack upgrades consume, one voltage tier apart.
const STACK_BLOCKS = {
  ...both(['tag:forge:storage_blocks/iron', 'item:minecraft:iron_block'], item('gtceu:steel_block')),
  ...both(['tag:forge:storage_blocks/gold', 'item:minecraft:gold_block'], item('gtceu:aluminium_block')),
  ...both(['tag:forge:storage_blocks/diamond', 'item:minecraft:diamond_block'], item('gtceu:stainless_steel_block')),
  ...both(['tag:forge:storage_blocks/netherite', 'item:minecraft:netherite_block'], item('gtceu:titanium_block'))
};
const IRON = ['tag:forge:ingots/iron', 'item:minecraft:iron_ingot'];
const GOLD = ['tag:forge:ingots/gold', 'item:minecraft:gold_ingot'];
const DIAMOND = ['tag:forge:gems/diamond', 'item:minecraft:diamond'];
const REDSTONE = ['tag:forge:dusts/redstone', 'item:minecraft:redstone'];
const STRING = ['tag:forge:string', 'item:minecraft:string'];
const PISTON = ['item:minecraft:piston', 'item:minecraft:sticky_piston'];
const GLASS = ['tag:forge:glass', 'item:minecraft:glass', 'tag:forge:glass/colorless'];

const ERA = {
  workshop: {
    ...both(IRON, item(gs('hand_forged_plate'))), ...both(GOLD, item('gtceu:gold_plate')),
    ...both(DIAMOND, item('gtceu:diamond_plate')), ...both(STRING, item(gs('fibre_cord')))
  },
  steam: {
    ...both(IRON, item('gtceu:bronze_plate')), ...both(REDSTONE, item('gtceu:bronze_plate')),
    ...both(GOLD, item('gtceu:bronze_plate')), ...both(DIAMOND, item(gs('sealed_boiler_joint')))
  },
  lv: {
    ...both(IRON, item('gtceu:steel_plate')), ...both(REDSTONE, tag('gtceu:circuits/lv')),
    ...both(GOLD, item('gtceu:steel_plate')), ...both(DIAMOND, tag('gtceu:circuits/lv')),
    ...both(PISTON, item('gtceu:lv_electric_piston')), ...both(GLASS, item('gtceu:tempered_glass')),
    'item:minecraft:redstone_block': item('gtceu:lv_battery_hull'), 'item:minecraft:bucket': item('gtceu:lv_electric_pump')
  },
  mv: {
    ...both(IRON, item('gtceu:aluminium_plate')), ...both(GOLD, item('gtceu:aluminium_plate')),
    ...both(DIAMOND, tag('gtceu:circuits/mv')), ...both(PISTON, item('gtceu:mv_electric_piston')),
    'item:minecraft:dispenser': item('gtceu:mv_electric_pump')
  }
};

// ---------------------------------------------------------------- Sophisticated Backpacks

const BACKPACK_ERAS = [
  // Auto smelting and the furnace family need a steam kitchen first.
  [/^(auto_)?(smelting|smoking|blasting)_upgrade/, 'steam'],
  [/^(compacting|magnet|pump|tank|battery|void|alchemy)_upgrade$/, 'lv'],
  [/^(advanced_|xp_pump)/, 'mv'],
  [/^stack_upgrade_|^stack_downgrade_|_conversion$/, 'workshop'],
  [/_upgrade$|^upgrade_base$/, 'workshop']
];

function rebuildBackpackUpgrades(add) {
  for (const id of Object.keys(data.stock).filter(id => id.startsWith('sophisticatedbackpacks:'))) {
    const path = id.split(':')[1];
    // Nether stars and end crystals already sit at the end of progression.
    if (/^(everlasting|inception)_upgrade$|omega|^chipped\//.test(path)) continue;
    const era = BACKPACK_ERAS.find(([pattern]) => pattern.test(path))?.[1];
    if (!era) continue;
    const rebuilt = substitute(stock(id), {...ERA[era], ...STACK_BLOCKS});
    if (rebuilt) add[id] = rebuilt;
  }
}

// ---------------------------------------------------------------- CC: Tweaked

function shaped(result, pattern, key, extra = {}) {
  return {type: 'minecraft:crafting_shaped', category: 'redstone', pattern, key, result: item(result), ...extra};
}

function rebuildComputers(add, remove) {
  const cc = name => 'computercraft:' + name;
  const al = item('gtceu:aluminium_plate'), mvCircuit = tag('gtceu:circuits/mv');
  // The normal computer is an MV assembler product; its peripherals follow it.
  add[cc('monitor_normal')] = shaped(cc('monitor_normal'), ['PPP', 'PGP', 'PCP'],
    {P: al, G: tag('forge:glass_panes'), C: mvCircuit});
  add[cc('disk_drive')] = shaped(cc('disk_drive'), ['PPP', 'PCP', 'PMP'],
    {P: al, C: mvCircuit, M: item('gtceu:mv_electric_motor')});
  add[cc('printer')] = shaped(cc('printer'), ['PMP', 'PCP', 'PDP'],
    {P: al, M: item('gtceu:mv_electric_motor'), C: mvCircuit, D: tag('forge:dyes/black')});
  add[cc('speaker')] = shaped(cc('speaker'), ['PPP', 'PNP', 'PCP'],
    {P: al, N: item('minecraft:note_block'), C: mvCircuit});
  add[cc('redstone_relay')] = shaped(cc('redstone_relay'), ['PRP', 'RMR', 'PRP'],
    {P: al, R: tag('forge:dusts/redstone'), M: item(cc('wired_modem'))});
  add[cc('wireless_modem_normal')] = shaped(cc('wireless_modem_normal'), ['PSP', 'PCP', 'PEP'],
    {P: al, S: item('gtceu:mv_sensor'), C: mvCircuit, E: item('gtceu:mv_emitter')});
  add[cc('wireless_modem_advanced')] = shaped(cc('wireless_modem_advanced'), ['PSP', 'PCP', 'PEP'],
    {P: item('gtceu:stainless_steel_plate'), S: item('gtceu:hv_sensor'), C: tag('gtceu:circuits/hv'),
      E: item('gtceu:hv_emitter')});
  add[cc('pocket_computer_normal')] = shaped(cc('pocket_computer_normal'), ['PPP', 'PCP', 'PGP'],
    {P: al, C: item(cc('computer_normal')), G: tag('forge:glass_panes')});
  add[cc('pocket_computer_advanced')] = shaped(cc('pocket_computer_advanced'), ['PPP', 'PCP', 'PGP'],
    {P: item('gtceu:tungsten_steel_plate'), C: item(cc('computer_advanced')), G: tag('forge:glass_panes')});
  add[cc('turtle_normal')] = shaped(cc('turtle_normal'), ['PRP', 'PCP', 'PHP'],
    {P: al, R: item('gtceu:mv_robot_arm'), C: item(cc('computer_normal')), H: tag('forge:chests/wooden')});
  add[cc('turtle_advanced')] = shaped(cc('turtle_advanced'), ['PRP', 'PCP', 'PHP'],
    {P: item('gtceu:tungsten_steel_plate'), R: item('gtceu:iv_robot_arm'), C: item(cc('computer_advanced')),
      H: tag('forge:chests/wooden')});
  // Gold upgrades would turn normal devices into advanced ones without the UV computer.
  remove.push(cc('computer_advanced_upgrade'), cc('turtle_advanced_upgrade'), cc('pocket_computer_advanced_upgrade'),
    cc('computer_advanced'), cc('computer_normal'));
}

// ---------------------------------------------------------------- Iron Chests, MEGA Cells, GregCrops

function rebuildStorage(add, remove) {
  const chests = {
    ...both(GLASS, item('gtceu:tempered_glass')),
    'item:minecraft:obsidian': item('gtceu:obsidian_plate'), 'tag:forge:obsidian': item('gtceu:obsidian_plate')
  };
  for (const id of Object.keys(data.stock).filter(id => id.startsWith('ironchest:'))) {
    const rebuilt = substitute(stock(id), chests);
    if (rebuilt) add[id] = rebuilt;
  }
  // MEGA components are ZPM parts, so the casing around them is too.
  const naquadah = item('gtceu:naquadah_alloy_plate');
  const mega = {
    'item:megacells:sky_steel_ingot': naquadah, 'tag:forge:ingots/sky_steel': naquadah,
    ...both([...IRON, 'tag:forge:ingots/copper', 'item:minecraft:copper_ingot',
      'tag:forge:ingots/netherite', 'item:minecraft:netherite_ingot'], naquadah)
  };
  for (const id of Object.keys(data.stock).filter(id => id.startsWith('megacells:'))) {
    const rebuilt = substitute(stock(id), mega);
    if (rebuilt) add[id] = rebuilt;
  }
  // Plant balls come from the GregTech compressor.
  remove.push(...data.plantBalls);
  // Crop sticks are treated rods lashed with fibre cord instead of four loose sticks.
  const cropStick = stock('gtibdcrops:shaped/crop_stick');
  add['gtibdcrops:shaped/crop_stick'] = {...cropStick, pattern: ['RCR', 'R R'],
    key: {R: item('gtceu:treated_wood_rod'), C: item(gs('fibre_cord'))}};
  const mug = substitute(stock('gtibdcrops:shaped/empty_mug'), {
    'item:minecraft:stone': item('minecraft:brick'), 'tag:forge:stone': item('minecraft:brick')
  });
  if (mug) add['gtibdcrops:shaped/empty_mug'] = mug;
}

// ---------------------------------------------------------------- Recycling

const RECYCLED_MACHINE = /^gtceu:((ulv|lv|mv|hv|ev|iv|luv|zpm|uv|uhv)_|(lp|hp)_steam_|steam_)|_machine_(hull|casing)$/;

function recyclingSuppressions(catalog, add) {
  const suppressed = new Set();
  for (const [id, recipe] of Object.entries({...catalog.add, ...add})) {
    if (!/^(zero_shift|gregsingularity):/.test(id)) continue;
    const results = recipe.result?.item ? [recipe.result.item]
      : (recipe.outputs?.item ?? []).map(output => output.content?.ingredient?.item);
    for (const result of results) {
      if (result && RECYCLED_MACHINE.test(result)) suppressed.add(result);
    }
  }
  return [...suppressed].sort();
}

// ---------------------------------------------------------------- Entry point

function progressionFixes(catalog, add, remove) {
  rebuildGregTechTools(catalog, add, remove);
  // GTSE ships cheaper workbench harvesters next to the Core assembler recipes.
  remove.push(...data.harvesters);
  rebuildBackpackUpgrades(add);
  rebuildComputers(add, remove);
  rebuildStorage(add, remove);
  // Diamond, emerald, lapis, quartz and amethyst ores go through the macerator and washing.
  // Redstone keeps its furnace route because the first LV circuits need it before the steam macerator.
  remove.push(...data.gemSmelts);
  // GT-- heavy ingots have no source, and nothing consumes the chips built from them.
  remove.push(...data.heavyChain);
  // The glass batch lost its recipe when glass returned to plain sand smelting.
  remove.push('zero_shift:masonry/fired_glass');
  return recyclingSuppressions(catalog, add);
}

module.exports = {progressionFixes, rebuildToolGrid, toolParts};
