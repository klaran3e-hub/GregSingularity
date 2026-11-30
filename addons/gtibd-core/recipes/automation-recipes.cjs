const {progressionFixes} = require('./progression-fixes.cjs');
const FLINT_FILE = 'gtceu:gregsingularity_stone_chisel';
const FILES = 'gtceu:tools/crafting_files';
const gs = name => 'gtceu:gregsingularity_' + name;
const item = (id, count = 1) => ({ item: id, count });

const steamProcesses = {
  iron_rivet: ['forge_hammer', item('gtceu:iron_rod')],
  copper_strap: ['forge_hammer', item('gtceu:double_copper_plate')],
  tin_wire_blank: ['forge_hammer', item('gtceu:tin_plate', 2)],
  hand_forged_plate: ['forge_hammer', item('gtceu:iron_plate')],
  sand_temper: ['macerator', {tag: 'minecraft:sand', count: 1}],
  coarse_flour: ['forge_hammer', item('minecraft:wheat')],
  flint_shard: ['macerator', item(gs('scored_flint_core'))],
  retting_bundle: ['compressor', item(gs('plant_fibre'), 2)],
  washed_fibre: ['extractor', item(gs('retted_bundle'))],
  fibre_cord: ['compressor', item(gs('washed_fibre'), 2)]
};

function material(ingredient, count) {
  return {content:{type:'gtceu:sized', count, ingredient}};
}

function circuit(configuration) {
  return {...material({type:'gtceu:circuit',configuration},1),chance:0};
}

function fluidInput(fluid, amount) {
  return {content:{amount,value:[{fluid}]}};
}

function route(machine, inputs, result, duration, eu, water = 0) {
  return {
    type:'gtceu:'+machine, category:'gtceu:'+machine, duration,
    tickInputs:{eu:[{content:eu}]},
    inputs:{item:inputs, ...(water ? {fluid:[fluidInput('minecraft:water',water)]} : {})},
    outputs:{item:[material({item:result.item}, result.count ?? 1)]}
  };
}

function getMaterials(recipe) {
  const grid = recipe.pattern ? recipe.pattern.join('').replaceAll(' ','').split('').map(key => recipe.key[key]) : recipe.ingredients;
  if (!grid) return null;
  const tools = (recipe['kubejs:actions'] ?? []).filter(action => action.type === 'keep' || action.type === 'damage');
  const ingredients = new Map();
  for (const ingredient of grid) {
    const key = JSON.stringify(ingredient);
    if (tools.some(action => JSON.stringify(action.filter_ingredient) === key)) continue;
    if (!ingredient) throw Error('Missing crafting ingredient');
    ingredients.set(key,(ingredients.get(key) ?? 0)+1);
  }
  return [...ingredients].map(([serialized, count])=>material(JSON.parse(serialized),count));
}

const cableSizes = {single:1, double:2, quadruple:4, octal:8, hex:16};
const dyeColors = [
  'white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
  'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'
];

const refractoryLining = new Set(['fired_lining', 'fired_refractory_liner', 'furnace_lining_insert'].map(gs));

function withoutLining(recipe) {
  if (recipe.inputs?.item) {
    recipe.inputs.item = recipe.inputs.item.filter(input => !refractoryLining.has(input.content.ingredient.item));
  } else if (recipe.key && recipe.pattern) {
    for (const [symbol, ingredient] of Object.entries(recipe.key)) {
      if (!refractoryLining.has(ingredient.item)) continue;
      recipe.pattern = recipe.pattern.map(row => row.replaceAll(symbol, ' '));
      delete recipe.key[symbol];
    }
  }
  return recipe;
}

function reviewLiningRecipes(catalog, add) {
  const recipesWithoutConsumedLining = [
    'pneumaticcraft:pressure_chamber_wall',
    'zero_shift:addons/steamadditions/steam_separator',
    'zero_shift:assembler/building/sea_lantern',
    'zero_shift:assembler/forestry/gendustry/dryer_upgrade',
    'zero_shift:assembler/foundry/alumina_charge',
    'zero_shift:assembler/hv/machine_casing',
    'zero_shift:assembler/me/sky_stone_small_brick',
    'zero_shift:assembler/mv/mv_machine_casing',
    'zero_shift:assembler/mv/phenolic_base',
    'zero_shift:assembler/mv/reinforced_stone',
    'zero_shift:assembler/petrochem/pack_coalescer',
    'zero_shift:assembler/petrochem/structural_casings',
    'zero_shift:assembler/railway/signal_relay',
    'zero_shift:assembler/railway/traction_housing',
    'zero_shift:assembler/space/gregsingularity_eva_boots',
    'zero_shift:assembler/vanilla_workshop/decorated_pot',
    'zero_shift:electric_blast_furnace/iv_metallurgy/blast_tungsten',
    'zero_shift:electric_blast_furnace/luv_metallurgy/blast_hssg',
    'zero_shift:electric_blast_furnace/luv_metallurgy/blast_niobium_titanium',
    'zero_shift:electric_blast_furnace/luv_metallurgy/blast_rhodium_plated_palladium',
    'zero_shift:electric_blast_furnace/me/reduce_silicon',
    'zero_shift:foundry/lv_input_bus',
    'zero_shift:foundry/lv_output_bus',
    'zero_shift:foundry/maintenance_hatch',
    'zero_shift:mixer/hv/charge_for_trial',
    'zero_shift:mixer/hv_foundry/mix_kanthal',
    'zero_shift:mixer/hv_foundry/mix_stainless',
    'zero_shift:mixer/iv_metallurgy/prepare_tungstensteel',
    'zero_shift:mixer/luv_metallurgy/prepare_hssg',
    'zero_shift:nether/chiseled_nether_bricks',
    'zero_shift:nether/chiseled_polished_blackstone',
    'zero_shift:nether/soul_lantern',
    'zero_shift:railway/rail_profile_blank',
    'zero_shift:vanilla_workshop/cauldron',
    'zero_shift:vanilla_workshop/enchanting_table',
    'zero_shift:vanilla_workshop/repeater'
  ];
  for (const id of recipesWithoutConsumedLining) {
    add[id] = withoutLining(structuredClone(add[id] ?? catalog.add[id]));
  }
  const processingInputs = /^(?:zero_shift:alloy_smelter\/astral_workshop\/smelting\/|zero_shift:assembler\/nether\/)/;
  for (const [id, original] of Object.entries(catalog.add)) {
    if (processingInputs.test(id) &&
        original.inputs?.item?.some(input => refractoryLining.has(input.content.ingredient.item))) {
      add[id] = withoutLining(structuredClone(add[id] ?? original));
    }
  }

  const bushing = 'zero_shift:fieldwork/bush';
  const copperBushing = structuredClone(catalog.add[bushing]);
  copperBushing.pattern = ['C C', ' H '];
  delete copperBushing.key.L;
  delete copperBushing.key.P;
  add[bushing] = copperBushing;

  const terminal = 'zero_shift:lv_workshop/hand_fit_terminals';
  add[terminal] = structuredClone(catalog.add[terminal]);
  add[terminal].key.L = {item:'gtceu:rubber_plate'};
  const batch = 'zero_shift:assembler/lv_workshop/fit_terminal_batch';
  add[batch] = structuredClone(catalog.add[batch]);
  add[batch].inputs.item.find(input => refractoryLining.has(input.content.ingredient.item))
    .content.ingredient.item = 'gtceu:rubber_plate';

  for (const id of [...recipesWithoutConsumedLining, bushing]) {
    const changed = add[id];
    if (!changed?.result?.item) continue;
    const output = changed.result.item.split('gregsingularity_')[1];
    const automation = add['zero_shift:assembler/automation/'+output];
    if (automation) automation.inputs.item = getMaterials(changed);
  }
}

function reviewChargeRecipes(catalog, add, remove) {
  const machineItem = (id, count = 1) => material({item:id}, count);
  const recipe = id => structuredClone(add[id] ?? catalog.add[id]);
  const copper = gs('washed_copper_grit');
  const nickel = gs('nickel_concentrate');
  const chromite = gs('chromite_concentrate');

  add['zero_shift:foundry/heater_alloy_charge'] = {
    type:'minecraft:crafting_shapeless', category:'misc',
    ingredients:[{item:copper},{item:copper},{item:copper},{item:nickel}],
    result:item(gs('heater_alloy_charge'))
  };
  add['zero_shift:mixer/foundry/blend_heater_alloy'] = route('mixer',
    [machineItem(copper,3),machineItem(nickel)],item(gs('heater_alloy_charge')),160,24);
  remove.push('zero_shift:assembler/automation/heater_alloy_charge');

  const coking = 'zero_shift:foundry/prepare_coking_charge';
  add[coking] = recipe(coking);
  add[coking].ingredients = add[coking].ingredients.filter(input => input.item !== gs('insulating_gum'));
  const cokingBatch = 'zero_shift:assembler/automation/coking_charge';
  add[cokingBatch] = recipe(cokingBatch);
  add[cokingBatch].inputs.item = getMaterials(add[coking]);

  const steel = 'zero_shift:foundry/prepare_steel_charge';
  add[steel] = recipe(steel);
  add[steel].pattern = add[steel].pattern.map(row => row.replaceAll('C',' '));
  delete add[steel].key.C;
  const steelBatch = 'zero_shift:mixer/workshop/prepare_steel_charge';
  add[steelBatch] = recipe(steelBatch);
  add[steelBatch].inputs.item = getMaterials(add[steel]);

  const inputs = {
    'zero_shift:assembler/foundry/alumina_charge': [
      machineItem(gs('washed_bauxite'),4),machineItem(gs('lime_flux'),2),machineItem('gtceu:coke_gem')
    ],
    'zero_shift:mixer/iv_metallurgy/prepare_nichrome': [
      machineItem(nickel,6),machineItem(chromite,2)
    ],
    'zero_shift:mixer/vacuum/load_titanium_charge': [
      machineItem(gs('purified_rutile'),3),machineItem('gtceu:aluminium_dust',3)
    ],
    'zero_shift:mixer/luv_metallurgy/prepare_niobium_titanium': [
      machineItem(gs('luv_niobium_cake'),2),machineItem('gtceu:titanium_dust',4)
    ],
    'zero_shift:mixer/luv_metallurgy/prepare_plated_palladium': [
      machineItem(gs('luv_rhodium_sponge'),2),machineItem('gtceu:palladium_dust',4)
    ]
  };
  for (const [id, ingredients] of Object.entries(inputs)) {
    add[id] = recipe(id);
    add[id].inputs.item = ingredients;
  }
  for (const id of [
    'zero_shift:mixer/hv_foundry/mix_kanthal',
    'zero_shift:mixer/hv_foundry/mix_stainless',
    'zero_shift:mixer/iv_metallurgy/prepare_nichrome',
    'zero_shift:mixer/vacuum/load_titanium_charge'
  ]) {
    add[id] = recipe(id);
    delete add[id].inputs.fluid;
  }
  const vacuum = 'zero_shift:mixer/vacuum/mix_vacuum_ceramic';
  add[vacuum] = recipe(vacuum);
  add[vacuum].inputs.item = add[vacuum].inputs.item.filter(input =>
    input.content.ingredient.item !== gs('pressed_insulation'));

  // Acceptance samples and reports authorize repeated batches without entering the product.
  for (const id of [
    'zero_shift:mixer/iv_metallurgy/prepare_tungstensteel',
    'zero_shift:assembler/drawers/netherite_storage_upgrade',
    'zero_shift:assembler/iv_electronics/prepare_sterile_mask',
    'zero_shift:assembler/me/entropy_manipulator',
    'zero_shift:assembler/me/spatial_anchor',
    'zero_shift:assembler/me/spatial_io_port'
  ]) {
    add[id] = recipe(id);
    for (const entry of add[id].inputs.item) {
      if (/^gtceu:gregsingularity_(?:hv_alloy_coupon|ev_commissioning_report)$/.test(entry.content.ingredient.item)) {
        entry.chance = 0;
      }
    }
  }
}

function restoreStageRecipes(catalog, add, remove) {
  const foundryId = 'zero_shift:addons/steamadditions/steam_foundry';
  const foundry = structuredClone(catalog.add[foundryId]);
  foundry.pattern = ['FBF', 'HMC', 'PWP'];
  foundry.key.C = {item:'gtceu:bronze_machine_casing'};
  foundry.key.W = {item:gs('fired_lining')};
  add[foundryId] = foundry;

  add['zero_shift:compressor/steam_metallurgy/press_double_bronze_plate'] = route('compressor',
    [material({item:'gtceu:bronze_plate'},2)], item('gtceu:double_bronze_plate'),120,8);

  const pipe = 'gtceu:steel_small_fluid_pipe';
  add['zero_shift:extruder/workshop/extrude_steel_small_fluid_pipe'] = route('extruder',[
    material({item:'gtceu:steel_ingot'},2),
    {...material({item:'gtceu:small_pipe_extruder_mold'},1),chance:0}
  ],item(pipe,2),180,24);
  remove.push('zero_shift:assembler/mv_equipment/steel_small_fluid_pipe');
}

function reviewMaterialRoles(catalog, add, remove) {
  const tinDrawing = "zero_shift:wiremill/lv_workshop/draw_tin_batch";
  const tinBatch = structuredClone(catalog.add[tinDrawing]);
  // The blank uses two plates. Four single wires return the same amount of tin when melted.
  tinBatch.outputs.item[0].content.count = 4;
  add[tinDrawing] = tinBatch;
  const copy = id => structuredClone(add[id] ?? catalog.add[id]);
  const dropItems = (recipe, extras) => {
    recipe.inputs.item = recipe.inputs.item.filter(entry => !extras.includes(entry.content.ingredient.item));
  };
  const tag = 'zero_shift:assembler/building/';
  for (const color of dyeColors) {
    const tinted = tag+color+'_stained_glass';
    add[tinted] = copy(tinted);
    dropItems(add[tinted],[gs('abrasive_paste')]);

    const glazed = tag+color+'_glazed_terracotta';
    add[glazed] = copy(glazed);
    dropItems(add[glazed],[gs('abrasive_paste'),'minecraft:'+color+'_dye']);
  }
  for (const age of ['', 'exposed_', 'weathered_', 'oxidized_']) {
    for (const form of ['', '_slab', '_stairs']) {
      const id = tag+'coat_waxed_'+age+'cut_copper'+form;
      add[id] = copy(id);
      dropItems(add[id],[gs('tool_binding')]);
      delete add[id].inputs.fluid;
    }
  }

  for (const [stage,metal,laminate] of [
    ['zpm_materials','vanadium_gallium','zpm_neutron_laminate'],
    ['uv_materials','cuprate','uv_structural_laminate']
  ]) {
    for (const size of ['double','quadruple','octal','hex']) {
      const id = 'zero_shift:assembler/'+stage+'/bundle_'+metal+'_'+size;
      const recipe = copy(id);
      dropItems(recipe,[gs(laminate)]);
      delete recipe.inputs.fluid;
      recipe.type = recipe.category = 'gtceu:packer';
      add[id.replace(':assembler/', ':packer/')] = recipe;
      remove.push(id);
    }
  }

  const blaze = 'zero_shift:assembler/nether/mill_blaze_powder';
  const blazeOutput = catalog.add[blaze].outputs.item[0].content.count;
  add['zero_shift:macerator/nether/mill_blaze_powder'] = route('macerator',
    [material({item:'minecraft:blaze_rod'},2)],item('minecraft:blaze_powder',blazeOutput),240,96);
  remove.push(blaze);

  for (const op of ['select_melon_seeds','select_pumpkin_seeds']) {
    const id = 'zero_shift:provisions/'+op;
    add[id] = copy(id);
    add[id].ingredients = add[id].ingredients.filter(entry => entry.item !== gs('washed_fibre'));
  }
  for (const crop of ['clean_melon','clean_pumpkin','sift_beet','sort_fern','sort_large_fern']) {
    const id = 'zero_shift:mixer/provisions/'+crop+'_seeds';
    add[id] = copy(id);
    dropItems(add[id],[gs('washed_fibre')]);
  }

  const fin = 'zero_shift:assembler/space/rocket_fin';
  add[fin] = copy(fin);
  dropItems(add[fin],[gs('fired_refractory_liner'),gs('kanthal_winding')]);
  add[fin].inputs.item.push(material({item:gs('iron_rivet')},2));
  delete add[fin].inputs.fluid;

  const nose = 'zero_shift:assembler/space/rocket_nose_cone';
  add[nose] = copy(nose);
  dropItems(add[nose],[gs('fired_refractory_liner'),gs('hv_switch_contact')]);
  add[nose].inputs.item.push(material({item:gs('iron_rivet')},4));
  delete add[nose].inputs.fluid;

  const seal = 'zero_shift:assembler/space/lunar_vacuum_seal';
  add[seal] = copy(seal);
  dropItems(add[seal],['gtceu:raw_bauxite',gs('kanthal_winding')]);
  add[seal].inputs.item.push(material({item:gs('washed_bauxite')},1));
}

function gregTechPetrochemistry(catalog, add, remove) {
  const moveThermalProcess = (id, machines, duration, eu, mold) => {
    const old = catalog.add['zero_shift:'+id];
    const itemStack = spec => material({item:spec.item},spec.count ?? 1);
    const liquid = spec => fluidInput(spec.fluid,spec.amount);
    const inputs = {}, outputs = {};
    if (old.item_input) inputs.item = [itemStack(old.item_input)];
    if (old.fluid_input) inputs.fluid = [liquid(old.fluid_input)];
    if (old.item_output) outputs.item = [itemStack(old.item_output)];
    if (old.fluid_output) outputs.fluid = [liquid(old.fluid_output)];
    if (mold) inputs.item = [...(inputs.item ?? []),{...material({item:mold},1),chance:0}];
    for (const machine of machines) {
      add['zero_shift:'+machine+'/'+id] = {
        type:'gtceu:'+machine, category:'gtceu:'+machine, duration,
        tickInputs:{eu:[{content:eu}]}, inputs, outputs
      };
    }
    remove.push('zero_shift:'+id);
  };

  moveThermalProcess('petrochem/dewater_crude',['centrifuge'],260,96);
  moveThermalProcess('petrochem/crack_naphtha',['chemical_reactor','large_chemical_reactor'],360,96);
  moveThermalProcess('petrochem/form_polyethylene_plate',['fluid_solidifier'],160,96,'gtceu:plate_casting_mold');
  moveThermalProcess('petrochem/impregnate_insulation',['chemical_bath'],240,96);
  moveThermalProcess('vacuum/recool_vacuum_loop',['vacuum_freezer'],260,480);
  moveThermalProcess('final_factory/recool_quench_mix',['vacuum_freezer'],320,425984);

  const refineryId = 'zero_shift:petrochem/refinery_four_fractions';
  const refinery = catalog.add[refineryId];
  const feed = fluidInput(refinery.input.fluid,refinery.input.amount*10);
  const fractions = refinery.results.map(result => fluidInput(result.fluid,result.amount*10));
  for (const [i,result] of refinery.results.entries()) {
    const product = result.fluid.split(':')[1];
    add['zero_shift:distillery/petrochem/washed_crude_to_'+product] = {
      type:'gtceu:distillery', category:'gtceu:distillery', duration:180,
      tickInputs:{eu:[{content:96}]},
      inputs:{item:[circuit(i+1)],fluid:[feed]},
      outputs:{fluid:[fractions[i]]}
    };
  }
  add['zero_shift:distillation_tower/petrochem/refinery_four_fractions'] = {
    type:'gtceu:distillation_tower', category:'gtceu:distillation_tower', duration:240,
    tickInputs:{eu:[{content:120}]}, inputs:{fluid:[feed]},
    outputs:{fluid:fractions}
  };
  remove.push(refineryId,'pneumaticcraft:refinery','pneumaticcraft:refinery_output');

  add['zero_shift:assembler/petrochem/mv_pressure_chamber_energy_hatch'] = route('assembler',[
    material({item:'pneumaticcraft:pressure_chamber_valve'},1),
    material({item:'gtceu:lv_energy_input_hatch'},1),
    material({tag:'gtceu:circuits/mv'},1),
    material({item:'gtceu:copper_double_cable'},2),
    material({item:'gtceu:steel_plate'},4)
  ],item('pneumaticcraft:gregsingularity_mv_energy_hatch'),280,96);

  const nativeParts = {
    'zero_shift:assembler/petrochem/mv_distillery': {
      'pneumaticcraft:small_tank':'gtceu:steel_drum',
      [gs('strainer_mesh')]:gs('refinery_tray')
    },
    'zero_shift:assembler/petrochem/mv_chemical_bath': {
      'pneumaticcraft:small_tank':'gtceu:steel_drum'
    },
    'zero_shift:assembler/hv/distillery': {
      'pneumaticcraft:refinery_output':'gtceu:stainless_steel_small_fluid_pipe'
    },
    'zero_shift:assembler/mv/mv_chemical_reactor': {
      'pneumaticcraft:pressure_chamber_valve':gs('packed_steam_valve'),
      'pneumaticcraft:regulator_tube_module':'gtceu:steel_small_fluid_pipe'
    },
    'zero_shift:assembler/mv/mv_electric_pump': {
      'pneumaticcraft:pressure_tube':'gtceu:steel_small_fluid_pipe'
    }
  };
  for (const [id, replacements] of Object.entries(nativeParts)) {
    const recipe = structuredClone(add[id] ?? catalog.add[id]);
    for (const input of recipe.inputs.item) {
      const ingredient = input.content.ingredient;
      if (Object.hasOwn(replacements,ingredient.item)) ingredient.item = replacements[ingredient.item];
    }
    add[id] = recipe;
  }
}

function restoreGregTechMachineParts(catalog, add) {
  const metals = {mv:"steel", hv:"stainless_steel", ev:"titanium", iv:"tungsten_steel",
    luv:"tungsten_steel", zpm:"naquadah_alloy", uv:"darmstadtium"};
  const conductors = {mv:"copper", hv:"gold", ev:"aluminium", iv:"platinum",
    luv:"platinum", zpm:"platinum", uv:"platinum"};
  const plumbing = {mv:"steel", hv:"stainless_steel", ev:"titanium", iv:"tungsten_steel",
    luv:"niobium_titanium", zpm:"niobium_titanium", uv:"niobium_titanium"};
  const previous = {mv:"lv", hv:"mv", ev:"hv", iv:"ev", luv:"iv", zpm:"luv", uv:"zpm"};
  const section = new RegExp("^zero_shift:assembler/(mv|hv|ev|iv|luv|zpm|uv)(?:_tools|_machines|_equipment)?/");
  const hydraulic = /(?:autoclave|brewery|canner|bath|reactor|distill|extractor|fermenter|pump|fluid|washer|scrubber|gas_collector|hermetic|super_tank)/;
  const electric = /(?:energy|electric|coil|solar|scanner|sensor|robot_arm|battery|power_unit)/;
  for (const [id, original] of Object.entries(catalog.add)) {
    const tier = section.exec(id)?.[1];
    if (!tier) continue;
    const recipe = add[id] ?? original;
    const product = recipe.outputs?.item?.[0]?.content?.ingredient?.item;
    if (!product?.startsWith("gtceu:") || product.startsWith("gtceu:gregsingularity_")) continue;
    const pipeSize = /_(tiny|small|normal|large|huge|quadruple|nonuple)_fluid_pipe$/.exec(product)?.[1];
    const pipe = pipeSize !== undefined;
    if (!recipe.inputs?.item?.some(({content}) => content.ingredient?.item?.startsWith("pneumaticcraft:") ||
        (pipe && content.ingredient?.item === "gtceu:rod_extruder_mold"))) continue;
    const metal = metals[tier];
    const line = "gtceu:" + plumbing[tier] + "_small_fluid_pipe";
    const contact = "gtceu:fine_" + conductors[tier] + "_wire";
    const connectingPart = pipe ? "gtceu:" + metal + "_ring" : hydraulic.test(product) ? line
      : electric.test(product) || id.includes("_tools/") ? contact : "gtceu:" + metal + "_screw";
    const housing = /(?:machine_casing|machine_hull|hermetic_casing|_frame|_drum)$/.test(product);
    const substitute = {
      pressure_tube: connectingPart, reinforced_pressure_tube: connectingPart, advanced_pressure_tube: connectingPart,
      regulator_tube_module: connectingPart, safety_tube_module: connectingPart,
      pressure_gauge_module: housing ? "gtceu:" + metal + "_screw"
        : pipe ? "gtceu:" + metal + "_ring" : "gtceu:electrum_foil",
      pressure_gauge: "gtceu:copper_foil",
      heat_sink: "gtceu:aluminium_foil", heat_pipe: line, vortex_tube: line,
      pressure_chamber_valve: gs("packed_steam_valve"),
      pressure_chamber_interface: product.endsWith("_electric_piston") ? "gtceu:" + metal + "_rod" : gs("packed_steam_valve"),
      pressure_chamber_wall: "gtceu:" + metal + "_frame",
      small_tank: "gtceu:steel_drum", turbine_rotor: "gtceu:stainless_steel_rotor",
      charging_module: contact, charging_station: "gtceu:" + previous[tier] + "_charger_4x",
      redstone_module: "gtceu:electrum_screw",
      liquid_compressor: "gtceu:" + previous[tier] + "_electric_pump",
      advanced_liquid_compressor: "gtceu:" + previous[tier] + "_electric_pump"
    };
    const updated = structuredClone(recipe);
    let changed = false;
    for (const part of updated.inputs.item) {
      const ingredient = part.content.ingredient;
      if (pipe && ingredient?.item === "gtceu:rod_extruder_mold") {
        const diameter = pipeSize === "quadruple" || pipeSize === "nonuple" ? "normal" : pipeSize;
        ingredient.item = "gtceu:" + diameter + "_pipe_extruder_mold";
        changed = true;
        continue;
      }
      if (!ingredient?.item?.startsWith("pneumaticcraft:")) continue;
      const replacement = substitute[ingredient.item.substring("pneumaticcraft:".length)];
      if (!replacement || replacement === product) continue;
      ingredient.item = replacement;
      changed = true;
    }
    if (!changed) continue;
    // Combine duplicate inputs when a native part was already present in the bill of materials.
    const inputs = new Map();
    for (const part of updated.inputs.item) {
      const {count, ...ingredient} = part.content;
      const key = JSON.stringify({...part,content:ingredient});
      const existing = inputs.get(key);
      if (existing) existing.content.count = (existing.content.count ?? 1) + (count ?? 1);
      else inputs.set(key,part);
    }
    updated.inputs.item = [...inputs.values()];
    if (id.startsWith("zero_shift:assembler/mv_equipment/") && product.endsWith("_quadruple_fluid_pipe")) {
      // The assembler also uses normal pipe stock for the large single-channel variant.
      updated.inputs.item.push(circuit(4));
    }
    add[id] = updated;
  }
}

function resolveMachineConflicts(add, remove) {
  const copperTools = ['axe','hoe','mining_hammer','pickaxe','shovel','sword'];
  for (const [index,tool] of copperTools.entries()) {
    const recipe = add['zero_shift:assembler/automation/copper_'+tool];
    recipe.inputs.item.push(circuit(index+1));
  }

  add['zero_shift:cutter/automation/rough_slat'] = route('cutter',
    [material({tag:'minecraft:planks'},1)],item(gs('rough_slat')),160,16,100);
  add['zero_shift:lathe/automation/haft_blank'] = route('lathe',
    [material({item:gs('rough_slat')},1)],item(gs('haft_blank')),160,16);
  remove.push('zero_shift:assembler/automation/rough_slat',
    'zero_shift:assembler/automation/haft_blank',
    'zero_shift:compressor/workshop/press_stamped_bronze_plate');
}

function reviewDecorationRecipes(catalog, add) {
  for (const wood of ['aeronos','glacian','strophar']) {
    const id = 'zero_shift:assembler/astral_workshop/'+wood+'_fence_gate';
    const base = catalog.add[id];
    add[id] = {...base,inputs:{item:[
      material({item:'ad_astra:'+wood+'_planks'},2),
      material({item:'minecraft:stick'},4),
      material({item:gs('copper_strap')},1)
    ]}};
  }
  const torch = 'zero_shift:assembler/nether/soul_torches';
  const base = catalog.add[torch];
  add[torch] = {...base,inputs:{item:[
    material({item:'minecraft:torch'},2),material({item:'minecraft:soul_soil'},1)
  ]}};
}

function addHarvesters(add) {
  const tiers = [
    ['lv','steel',24,144],
    ['mv','aluminium',96,288],
    ['hv','stainless_steel',384,432],
    ['ev','titanium',1536,576],
    ['iv','tungsten_steel',6144,864]
  ];
  for (const [index,[tier,metal,eu,solder]] of tiers.entries()) {
    const result = 'gtse:'+tier+'_harvester';
    const inputs = [
      material({item:'gtceu:'+tier+'_machine_hull'},1),
      material({item:'gtceu:'+tier+'_robot_arm'},1),
      material({item:'gtceu:'+tier+'_sensor'},1),
      material({tag:'gtceu:circuits/'+tier},2),
      material({item:'gtceu:'+metal+'_plate'},4)
    ];
    if (index) inputs.push(material({item:'gtse:'+tiers[index-1][0]+'_harvester'},1));
    const recipe = route('assembler',inputs,item(result),480+index*160,eu);
    recipe.inputs.fluid = [fluidInput('gtceu:soldering_alloy',solder)];
    add['zero_shift:assembler/addons/gtse/'+tier+'_harvester'] = recipe;
  }
}

const lvCircuits = new Set(['basic_electronic_circuit','basic_integrated_circuit','microchip_processor']
  .map(name => 'gtceu:'+name));

function acceptAnyLvCircuit(ingredient) {
  if (Array.isArray(ingredient)) return ingredient.map(acceptAnyLvCircuit);
  if (ingredient?.item && lvCircuits.has(ingredient.item) && Object.keys(ingredient).length === 1) {
    return {tag:'gtceu:circuits/lv'};
  }
  return ingredient;
}

function shareLvCircuitInputs(catalog, add) {
  for (const [id,base] of Object.entries({...catalog.add,...add})) {
    if (!JSON.stringify([base.key,base.ingredients,base.inputs?.item]).match(
      /gtceu:(?:basic_electronic_circuit|basic_integrated_circuit|microchip_processor)"/)) continue;
    const recipe = structuredClone(base);
    if (recipe.key) {
      for (const symbol of Object.keys(recipe.key)) recipe.key[symbol] = acceptAnyLvCircuit(recipe.key[symbol]);
    }
    if (recipe.ingredients) recipe.ingredients = recipe.ingredients.map(acceptAnyLvCircuit);
    for (const input of recipe.inputs?.item ?? []) {
      if (input.content?.type === 'gtceu:sized') {
        input.content.ingredient = acceptAnyLvCircuit(input.content.ingredient);
      }
    }
    add[id] = recipe;
  }
}

function consolidateMachineInputs(catalog, add) {
  for (const [id, base] of Object.entries({...catalog.add,...add})) {
    if (!base.type.startsWith('gtceu:') || !Array.isArray(base.inputs?.item)) continue;
    const inputs = new Map();
    for (const input of base.inputs.item) {
      if (input.content?.type !== 'gtceu:sized' || input.chance === 0) continue;
      const {count, ...ingredient} = input.content;
      const key = JSON.stringify({...input,content:ingredient});
      if (!inputs.has(key)) inputs.set(key,[]);
      inputs.get(key).push(input);
    }
    const duplicates = [...inputs.values()].filter(group => group.length > 1);
    if (!duplicates.length) continue;
    const replacements = new Map();
    for (const [first,...rest] of duplicates) {
      const count = rest.reduce((sum, entry) => sum + entry.content.count, first.content.count);
      replacements.set(first,{...first,content:{...first.content,count}});
      for (const entry of rest) replacements.set(entry,null);
    }
    add[id] = {
      ...base,
      inputs:{...base.inputs,item:base.inputs.item.map(input =>
        replacements.has(input) ? replacements.get(input) : input).filter(Boolean)}
    };
  }
}

function balanceRecipes(catalog, add, remove) {
  const machineItem = (id, count = 1) => material({item:id}, count);
  const recipe = id => structuredClone(add[id] ?? catalog.add[id]);

  add['zero_shift:forming_press/foundry/form_steel_frame'] = route('forming_press',
    [machineItem('gtceu:double_steel_plate')], item(gs('pressed_steel_frame')), 180, 24);

  const wood = 'zero_shift:mixer/foundry/treat_wood';
  add[wood] = recipe(wood);
  add[wood].inputs.item = add[wood].inputs.item.filter(input => input.content.ingredient.item !== gs('wooden_joint'));

  add['zero_shift:assembler/workshop/seal_universal_fluid_cell'] = route('assembler', [
    machineItem('gtceu:tin_plate', 2), machineItem('minecraft:glass_pane'), machineItem('gtceu:rubber_plate')
  ], item('gtceu:universal_fluid_cell'), 120, 24);

  // Rubber sheets come only from liquid rubber (LV chemical reactor, then the fluid solidifier or cutter).
  remove.push('gtceu:alloy_smelter/rubber_sheet', 'gtceu:alloy_smelter/rubber_bar',
    'gtceu:extruder/extrude_rubber_to_plate', 'gtceu:extruder/extrude_rubber_dust_to_plate',
    'zero_shift:alloy_smelter/workshop/cure_rubber_sheets');
  // Before rubber, the first tin and red alloy cables are wrapped by hand in creosote-tarred cloth, as early
  // GregTech did with cloth and string. Two strips and a string per cable; the assembler with liquid rubber is cheaper.
  add['zero_shift:workshop/tar_cloth'] = {
    type:'kubejs:shapeless', result:item(gs('tarred_cloth'), 3),
    ingredients:[{item:'minecraft:white_carpet'}, {item:'minecraft:white_carpet'}, {item:'minecraft:white_carpet'},
      {item:'gtceu:creosote_bucket'}],
    'kubejs:actions':[{type:'replace', filter_ingredient:{item:'gtceu:creosote_bucket'}, item:item('minecraft:bucket')}]
  };
  add['zero_shift:chemical_bath/workshop/tar_cloth'] = {
    ...route('chemical_bath', [machineItem('minecraft:white_carpet')], item(gs('tarred_cloth')), 200, 7),
    inputs:{item:[machineItem('minecraft:white_carpet')], fluid:[fluidInput('gtceu:creosote', 250)]}
  };
  for (const metal of ['tin', 'red_alloy']) {
    add['zero_shift:workshop/wrap_'+metal+'_cable_in_cloth'] = {
      type:'minecraft:crafting_shapeless', category:'misc',
      ingredients:[{item:'gtceu:'+metal+'_single_wire'}, {item:gs('tarred_cloth')}, {item:gs('tarred_cloth')}, {item:'minecraft:string'}],
      result:item('gtceu:'+metal+'_single_cable')
    };
  }

  add['zero_shift:lv/wrap_tin_cable'] = {
    type:'minecraft:crafting_shapeless', category:'misc',
    ingredients:[{item:'gtceu:tin_single_wire'}, {item:'gtceu:rubber_plate'}],
    result:item('gtceu:tin_single_cable')
  };

  const tunedMaterials = new Set();
  for (const [id, original] of Object.entries(catalog.add)) {
    if (original.type !== 'gtceu:assembler') continue;
    const output = original.outputs?.item?.[0]?.content;
    const cable = /^gtceu:(.+)_(single|double|quadruple|octal|hex)_cable$/.exec(output?.ingredient?.item);
    if (!cable) continue;
    const [, metal, size] = cable;
    const wire = 'gtceu:'+metal+'_'+size+'_wire';
    if (!original.inputs.item.some(input => input.content.ingredient.item === wire)) continue;
    const rubber = original.inputs.fluid?.some(input => input.content.value?.some(value => value.fluid === 'gtceu:silicone_rubber'))
      ? 'gtceu:silicone_rubber' : 'gtceu:rubber';
    tunedMaterials.add(metal);
    add[id] = recipe(id);
    add[id].inputs = {
      item:[machineItem(wire, output.count)],
      fluid:[fluidInput(rubber, 72 * cableSizes[size] * output.count)]
    };
  }
  for (const metal of tunedMaterials) {
    for (const size of Object.keys(cableSizes)) {
      for (const insulation of ['rubber', 'silicone', 'styrene_butadiene']) {
        remove.push('gtceu:assembler/cover_'+metal+'_wire_gt_'+size+'_'+insulation);
      }
      remove.push('gtceu:assembler/cover_'+metal+'_wire_gt_'+size);
    }
  }
  // GTCEu also supplies hand insulation for these two stock low-voltage conductors.
  for (const metal of ['lead','red_alloy']) {
    for (const strands of Object.values(cableSizes)) remove.push('gtceu:shapeless/'+metal+'_cable_'+strands);
  }

  // Replace the pack's panel cuts with the original six-glass crafting layout.
  remove.push('zero_shift:masonry/glass_pane');
  const panes = (name, glass) => ({
    type:'minecraft:crafting_shaped', category:'building', pattern:['GGG','GGG'],
    key:{G:{item:'minecraft:'+glass}}, result:item('minecraft:'+name,16)
  });
  add['minecraft:glass_pane'] = panes('glass_pane','glass');
  for (const color of dyeColors) {
    const name = color+'_stained_glass_pane';
    remove.push('zero_shift:building/'+name);
    add['minecraft:'+name] = panes(name,color+'_stained_glass');
    add['minecraft:'+name+'_from_glass_pane'] = {
      type:'minecraft:crafting_shaped', category:'building', pattern:['GGG','GDG','GGG'],
      key:{G:{item:'minecraft:glass_pane'},D:{item:'minecraft:'+color+'_dye'}},
      result:item('minecraft:'+name,8)
    };
  }

  const revisedGrid = {
    'zero_shift:lv/coat_circuit_board': ['GPG','P P','GPG'],
    'zero_shift:lv/form_resistor_core': ['CDC',' D '],
    'zero_shift:lv/glass_tube_blank': ['GG','GG'],
    'zero_shift:foundry/iron_pressure_slug': ['III',' H ',' I ']
  };
  for (const [id, pattern] of Object.entries(revisedGrid)) {
    const updated = recipe(id);
    updated.pattern = pattern;
    updated.key = Object.fromEntries(Object.entries(updated.key).filter(([symbol]) => pattern.some(row => row.includes(symbol))));
    add[id] = updated;
    const assembler = 'zero_shift:assembler/automation/'+updated.result.item.split('gregsingularity_')[1];
    if (add[assembler]) add[assembler].inputs.item = getMaterials(updated);
  }
  const casing = 'zero_shift:assembler/lv_equipment/lv_hermetic_casing';
  add[casing] = recipe(casing);
  add[casing].inputs.item = add[casing].inputs.item.filter(({content}) =>
    content.ingredient.item !== 'gtceu:lv_machine_casing' &&
    !(content.ingredient.item === gs('sealed_boiler_joint') && content.count === 2));
  reviewLiningRecipes(catalog,add);
  // These workshop routes overlap other products in the machine lookup without a selector.
  const workshopModes = {axe_head:13, pick_head:14};
  for (const [part, mode] of Object.entries(workshopModes)) {
    add['zero_shift:assembler/automation/'+part].inputs.item.push(circuit(mode));
  }
}

function automationRecipes(catalog) {
  const add = {};
  const remove = ['zero_shift:masonry/glass_batch'];
  add['minecraft:glass'] = {
    type:'minecraft:smelting', category:'blocks', ingredient:{tag:'minecraft:sand'},
    result:'minecraft:glass', cookingtime:200, experience:0.1
  };

  const recipes = Object.entries(catalog.add);
  for (const [id, original] of recipes) {
    if (!/^(minecraft:crafting_|kubejs:)/.test(original.type) ||
        id === 'zero_shift:masonry/stone_chisel' || !JSON.stringify(original).includes(FLINT_FILE)) continue;
    const recipe = JSON.parse(JSON.stringify(original).replaceAll(JSON.stringify({item:FLINT_FILE}), JSON.stringify({tag:FILES})));
    if (id === 'zero_shift:lv/cut_tin_blank') {
      recipe.pattern = ['TCT'];
      delete recipe.key.L;
    }
    add[id] = recipe;
  }

  // These materials have dedicated machine routes in the base catalog.
  const existing = new Set(recipes.flatMap(([, recipe]) => recipe.type.startsWith('gtceu:')
    ? (recipe.outputs?.item ?? []).map(out=>out.content?.ingredient?.item).filter(Boolean) : []));
  const made = new Set();
  for (const [id, original] of recipes) {
    const recipe = add[id] ?? original;
    const result = recipe.result;
    if (!result || !/^(minecraft:crafting_|kubejs:)/.test(recipe.type) ||
        !/^(?:gtceu|forestry|ad_astra|kubejs):gregsingularity_/.test(result.item ?? '') ||
        remove.includes(id)) continue;
    const output = result.item.split('gregsingularity_')[1];
    const steam = steamProcesses[output];
    if (made.has(output) || (existing.has(result.item) && !steam)) continue;
    let inputs = getMaterials(recipe);
    if (!inputs?.length) continue;
    let machine = 'assembler';
    let eu = id.includes(':mv/') || id.includes(':petrochem/') ? 40 : 16;
    let water = 0;
    if (steam) {
      const [type, input] = steam;
      const {count,...ingredient} = input;
      machine = type;
      inputs = [material(ingredient,count)];
      eu = 4;
    } else if (output === 'turned_spindle') {
      machine = 'lathe';
      inputs = [material({item:gs('tool_handle')},1)];
    } else if (/^(abrasive_paste|clay_mortar|ramming_mix|wet_lining|camp_dough|bronze_charge)$/.test(output)) {
      machine = 'mixer';
      if (output === 'camp_dough') {
        inputs = [material({item:gs('coarse_flour')},1)];
        water = 250;
      }
    }
    if (inputs.length > (machine === 'assembler' ? 9 : machine === 'mixer' ? 6 : 1)) throw Error('Machine input slots exceeded for '+id);
    if (recipe['kubejs:actions']?.some(action=>action.type==='replace') && output !== 'camp_dough') {
      throw Error('Container remainder requires explicit machine recipe for '+id);
    }
    add['zero_shift:'+machine+'/automation/'+output] = route(machine,inputs,result,160,eu,water);
    made.add(output);
  }
  // A proper assembling recipe preserves the original bill of materials as an alternative to turning a handle.
  const spindle = catalog.add['zero_shift:fieldwork/spindle'];
  add['zero_shift:assembler/automation/turned_spindle_assembled'] =
    route('assembler',getMaterials(spindle),spindle.result,120,16);
  balanceRecipes(catalog,add,remove);
  reviewChargeRecipes(catalog,add,remove);
  restoreStageRecipes(catalog,add,remove);
  reviewMaterialRoles(catalog,add,remove);
  gregTechPetrochemistry(catalog,add,remove);
  restoreGregTechMachineParts(catalog,add);
  // Keep primitive firing available and offer repeatable production from steam onward.
  for (const [source, name, duration, eu] of [
    ['fieldwork/fire_fired_tuyere','fire_tuyere',160,8],
    ['fieldwork/fire_ingot_mould','fire_ingot_mould',160,8],
    ['hv_foundry/fire_refractory','fire_refractory_liner',320,96]
  ]) {
    const firing = catalog.add['zero_shift:'+source];
    add['zero_shift:alloy_smelter/automation/'+name] = route('alloy_smelter',[
      material(firing.ingredient,1)
    ],firing.result,duration,eu);
  }
  const cartridge = catalog.add['zero_shift:drawers/cartridge'];
  add['zero_shift:assembler/automation/drawer_cartridge'] = route('assembler',
    getMaterials(cartridge),cartridge.result,160,24);
  resolveMachineConflicts(add,remove);
  reviewDecorationRecipes(catalog,add);
  addHarvesters(add);
  const suppressRecycling = progressionFixes(catalog,add,remove);
  shareLvCircuitInputs(catalog,add);
  consolidateMachineInputs(catalog,add);
  const disabled = new Set(remove);
  for (const id of disabled) delete add[id];
  useCoreToolRecipes(catalog,add,disabled);
  return {add,remove:[...disabled],suppress_recycling:suppressRecycling};
}

// Core's own serializers replace KubeJS ingredient actions, so tool wear no longer depends on KubeJS.
// This runs last because the machine routes above read kubejs:actions to leave tools out of inputs.
function useCoreToolRecipes(catalog, add, disabled) {
  const types = {'kubejs:shaped':'gregsingularity:tool_shaped', 'kubejs:shapeless':'gregsingularity:tool_shapeless'};
  for (const [id, original] of Object.entries({...catalog.add, ...add})) {
    if (!types[original.type] || disabled.has(id)) continue;
    const {'kubejs:actions':actions = [], ...recipe} = add[id] ?? original;
    recipe.type = types[original.type];
    recipe.tool_actions = actions.map(action => {
      const converted = {type:action.type, ingredient:action.filter_ingredient};
      if (action.type === 'damage') converted.damage = action.damage ?? 1;
      else if (action.type === 'replace') converted.result = action.item;
      else if (action.type !== 'keep') throw Error('Unsupported KubeJS action '+action.type+' in '+id);
      return converted;
    });
    add[id] = recipe;
  }
}

module.exports = {automationRecipes};
