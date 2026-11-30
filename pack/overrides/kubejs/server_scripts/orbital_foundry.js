ServerEvents.recipes(event => {
  const ad = name => 'ad_astra:' + name
  const gt = name => 'gtceu:' + name
  const k = name => global.gsItemId(name)
  const oil = k('mv_dielectric_oil')
  const lube = gt('lubricant')
  const solder = gt('soldering_alloy')
  const steel = gt('stainless_steel_plate')
  const seal = k('chemical_grade_seal')
  const winding = k('kanthal_winding')
  const frame = k('pressed_steel_frame')
  const gasket = k('lunar_vacuum_seal')
  const martian = k('martian_pressure_liner')
  const screen = k('venus_thermal_screen')
  const crystal = k('glacio_reference_crystal')
  const prefix = 'zero_shift:space/'
  const flightFuels = ["ad_astra:fuel","kubejs:lunar_transfer_fuel","ad_astra:cryo_fuel","kubejs:calorite_flight_gel","kubejs:survey_propellant","kubejs:europa_transfer_medium","kubejs:titan_flight_matrix"]
  flightFuels.forEach(fluid => {
    const bucket = fluid + '_bucket'
    const name = fluid.split(':')[1]
    event.remove({type:gt('canner'),output:bucket})
    event.remove({type:gt('canner'),input:bucket})
    event.recipes.gtceu.canner(prefix+'pack_fuel_'+name)
      .itemInputs('minecraft:bucket').inputFluids(Fluid.of(fluid,1000)).itemOutputs(bucket).duration(80).EUt(24)
    event.recipes.gtceu.canner(prefix+'unpack_fuel_'+name)
      .itemInputs(bucket).outputFluids(Fluid.of(fluid,1000)).itemOutputs('minecraft:bucket').duration(80).EUt(24)
  })
  function process(type, id, items, fluid, amount, result, ticks, eu) {
    const recipe = event.recipes.gtceu[type](prefix + id)
    items.forEach(item => recipe.itemInputs(item))
    if (fluid) recipe.inputFluids(Fluid.of(fluid, amount))
    return recipe.itemOutputs(result).duration(ticks).EUt(eu)
  }
  function part(name, items, fluid, amount, ticks, eu, count) {
    const output = ad(name)
    event.remove({output:output})
    return process('assembler', name, items, fluid, amount, Item.of(output,count || 1), ticks, eu || 480)
  }

  const frameRecipe = ad('engine_frame')
  event.remove({output:frameRecipe})
  process('forming_press','nether_engine_frame',['4x ' + steel,'2x ' + winding,k('hot_kanthal_billet'),k('hv_arc_shield')],null,0,frameRecipe,640,384)
    .dimension('minecraft:the_nether')
  part('rocket_fin',['2x '+steel,k('fired_refractory_liner'),winding,frame],lube,200,360,384,2)
  part('rocket_nose_cone',['4x '+steel,'2x '+k('ceramic_hv_substrate'),k('hv_switch_contact'),k('fired_refractory_liner')],solder,288,660)
  part('oxygen_gear',[gt('steel_fluid_cell'),gt('hv_electric_pump'),gt('steel_small_fluid_pipe'),seal,k('mv_impregnated_insulation')],oil,250,580)
  part('steel_tank',[gt('steel_fluid_cell'),'4x '+steel,'2x '+winding,ad('engine_frame'),'2x '+seal],lube,450,620)
  part('steel_engine',[ad('engine_frame'),gt('hv_electric_motor'),gt('hv_electric_pump'),'4x '+winding,'2x '+steel,k('hv_switch_contact')],oil,650,1180)
  event.remove({output:ad('launch_pad')})
  part('gregsingularity_launch_pad_tier_1', ['2x '+gt('hv_machine_casing'), '8x '+frame,
    '12x '+steel, '2x '+gt('hv_electric_piston'), '2x '+k('hv_arc_shield'), gt('hv_sensor')],
    solder, 864, 1480)
  part('nasa_workbench',[gt('hv_machine_hull'),gt('hv_robot_arm'),'2x '+gt('advanced_integrated_circuit'),ad('engine_frame'),'4x '+steel,k('mv_impregnated_insulation')],oil,750,1320)
  event.custom({type:ad('space_station_recipe'),dimension:ad('earth_orbit'),structure:ad('space_station'),
    ingredients:[[steel,32],[frame,12],[gt('steel_fluid_cell'),8],[k('hv_arc_shield'),4]].map(row=>({ingredient:{item:row[0]},count:row[1]}))
  }).id(prefix+'earth_orbit_station')
  const eva = slot => 'gregsingularity_eva_' + (slot === 'chestplate' ? 'chest' : slot)
  const suits = [
    ['helmet',gt('steel_fluid_cell'),'minecraft:glass_pane'],['chestplate',ad('oxygen_gear'),gt('steel_fluid_cell')],
    ['leggings',gt('steel_fluid_cell'),gt('steel_ring')],['boots',k('fired_refractory_liner'),gt('steel_spring')]
  ]
  suits.forEach(([slot,tool,lining]) => part(eva(slot),
    [tool,lining,'2x '+steel,'2x '+k('mv_impregnated_insulation'),'2x '+seal],oil,250,520,384))
  const expedition = [
    ['helmet',ad(eva('helmet')),gt('hv_sensor')],
    ['chestplate',ad('gregsingularity_eva_chest'),gt('stainless_steel_drum')],
    ['leggings',ad(eva('leggings')),gt('steel_ring')],
    ['boots',ad(eva('boots')),gt('steel_spring')]
  ]
  expedition.forEach(([slot,base,hardware]) => {
    part('gregsingularity_heat_'+slot,[base,hardware,'2x '+winding,
      '2x '+k('fired_refractory_liner'),k('hv_arc_shield')],solder,144,640,480)
    part('gregsingularity_cryo_'+slot,[base,hardware,'3x '+k('mv_impregnated_insulation'),
      '2x '+seal,'2x '+steel],oil,300,720,480)
  })
  part('oxygen_distributor',[gt('hv_machine_hull'),gt('hv_canner'),gt('stainless_steel_drum'),'2x '+ad('desh_plate'),gasket,gt('hv_electric_pump')],oil,600,900)

  part('gregsingularity_navigation_beacon',[gt('hv_sensor'),ad('radio'),'2x '+ad('desh_plate'),gt('advanced_integrated_circuit'),gasket],lube,180,440,384)

  event.recipes.gtceu.chemical_reactor(prefix+'flight_fuel')
    .itemInputs(k('cracking_catalyst')).inputFluids(Fluid.of(gt('diesel'),1000),Fluid.of(gt('refinery_gas'),250))
    .itemOutputs(k('activated_carrier')).outputFluids(Fluid.of(k('stabilized_flight_blend'),1000)).duration(540).EUt(384)
  event.recipes.gtceu.extractor(prefix+'melt_ice_shards')
    .itemInputs('4x '+ad('ice_shard')).outputFluids(Fluid.of('minecraft:water',1000)).duration(300).EUt(96)
  event.custom({type:ad('oxygen_loading'),input:{ingredient:{tag:'zero_shift:flight_oxygen'},millibuckets:10},
    result:{fluid:ad('oxygen'),millibuckets:10},cookingtime:1,energy:30}).id(prefix+'load_flight_oxygen')
  event.recipes.gtceu.distillery(prefix+'distill_flight_blend').notConsumable(k('heat_exchange_core'))
    .inputFluids(Fluid.of(k('stabilized_flight_blend'),1000)).outputFluids(Fluid.of(ad('fuel'),1000)).duration(400).EUt(384)
  event.recipes.gtceu.chemical_reactor(prefix+'cryo_fuel')
    .itemInputs(ad('ice_shard')).inputFluids(Fluid.of(ad('fuel'),1000),Fluid.of(k('chilled_vacuum_coolant'),200))
    .outputFluids(Fluid.of(ad('cryo_fuel'),1000),Fluid.of(k('warm_vacuum_coolant'),200)).duration(600).EUt(1920)

  const metals = [['desh','moon',480,1750],['ostrum','mars',1920,2450],['calorite','venus',7680,2700]]
  metals.forEach(([metal,world,eu,temperature]) => {
    for (const raw of ['raw_'+metal, 'raw_'+metal+'_block', world+'_'+metal+'_ore', 'deepslate_'+metal+'_ore']) {
      for (const form of ['ingot','nugget','plate']) event.remove({input:ad(raw),output:ad(metal+'_'+form)})
    }
    event.remove({mod:'ad_astra',output:ad(metal+'_ingot'),type:'minecraft:smelting'})
    event.remove({mod:'ad_astra',output:ad(metal+'_ingot'),type:'minecraft:blasting'})
    event.remove({output:ad(metal+'_plate')})
    process('electric_blast_furnace','smelt_'+metal,[k('mill_'+world+'_assay'),k('lime_flux')],gt('argon'),100,'2x '+ad(metal+'_ingot'),620,eu).blastFurnaceTemp(temperature)
    process('bender','roll_'+metal,[ad(metal+'_ingot')],null,0,ad(metal+'_plate'),310,eu)
  })
  process('assembler','lunar_vacuum_seal',[k('mill_moon_assay'),gt('raw_bauxite'),'2x '+steel,winding,k('pressure_gasket')],oil,250,'2x '+gasket,640,384).dimension(ad('moon'))
  for (const [slot, lining] of [['helmet',gt('cleanroom_glass')],['chestplate',ad('oxygen_gear')],
        ['leggings',gt('titanium_ring')],['boots',k('sintered_vacuum_tile')]]) {
    var refractorySuitPart = 'gregsingularity_refractory_'+slot
    part(refractorySuitPart, [ad(eva(slot)),'2x '+ad('ostrum_plate'),gt('titanium_plate'),
      'minecraft:netherite_ingot',lining,k('vacuum_gasket')],k('ev_clean_rinse'),250,800,1920)
    part('gregsingularity_pressure_'+slot,[ad(refractorySuitPart),
      '6x '+gt('rhodium_plated_palladium_plate'),'4x '+martian,
      gt(slot==='chestplate'?'luv_electric_pump':'luv_sensor'),screen],solder,864,1360,30720)
  }
  process('chemical_bath','mercury_thermal_insert',[k('mill_mercury_assay')],
    k('chilled_vacuum_coolant'),500,k('ev_mercury_thermal_insert'),900,1920)
    .outputFluids(Fluid.of(k('warm_vacuum_coolant'),500)).dimension(ad('mercury'))
  process('assembler','martian_pressure_liner',[k('mill_mars_assay'),gt('raw_scheelite'),'2x '+ad('ostrum_plate'),k('ev_liner_preform'),k('ev_mercury_thermal_insert')],k('ev_clean_rinse'),500,'2x '+martian,820,1920).dimension(ad('mars'))
  process('chemical_bath','wash_martian_grain',[k('mill_mars_assay')],k('tungsten_leach_solution'),500,
    '2x '+k('iv_mars_refractory_grain'),760,6144)
    .outputFluids(Fluid.of(k('spent_tungsten_leach'),500)).dimension(ad('mars'))
  process('assembler','venus_thermal_screen',[k('iv_venus_panel_blank'),k('mill_venus_assay'),k('iv_mars_refractory_grain'),
    '2x '+k('sintered_vacuum_tile'),winding],solder,576,'2x '+screen,1000,7680).dimension(ad('venus'))
  process('assembler','glacio_reference_crystal',[k('luv_glacio_seed'),k('luv_venus_timing_prism'),k('luv_plasma_coupon'),
    gt('raw_naquadah'),'4x '+ad('ice_shard'),k('luv_ceres_salt_concentrate')],k('luv_optical_coolant'),750,'2x '+crystal,1260,30720)
    .notConsumable(k('luv_cryo_cartridge')).dimension(ad('glacio'))

  const rockets = [
    ['steel','hv',480,ad('engine_frame'),null,[gt('hv_machine_casing'),gt('hv_machine_casing'),frame,frame,k('fired_refractory_liner'),k('fired_refractory_liner')]],
    ['desh','ev',1920,gasket,'steel',[]],['ostrum','iv',7680,martian,'desh',[]],['calorite','luv',30720,screen,'ostrum',[]]
  ]
  rockets.forEach(([metal,tier,eu,local,previous,skin],index) => {
    if (previous) {
      part('gregsingularity_launch_pad_tier_' + (index + 1), ['2x '+gt(tier+'_machine_casing'),
        '8x '+frame, '12x '+ad(metal+'_plate'), '2x '+gt(tier+'_electric_piston'),
        '2x '+local, gt(tier+'_sensor'), '4x '+k('fired_refractory_liner')],
        solder, 864 * (index + 1), 1480 + 360 * index, eu)
      part(metal+'_tank',[ad(previous+'_tank'),'4x '+ad(metal+'_plate'),local,gt(tier+'_electric_pump'),seal],lube,650,820,eu)
      part(metal+'_engine',[ad(previous+'_engine'),ad('engine_frame'),'4x '+ad(metal+'_plate'),local,gt(tier+'_electric_motor'),gt(tier+'_electric_pump')],oil,850,1220,eu)
      var plate=ad(metal+'_plate'); skin=[ad('tier_'+index+'_rocket'),local,plate,plate,plate,plate]
    }
    const name='tier_'+(index+1)+'_rocket', fin=ad('rocket_fin'),tank=ad(metal+'_tank'),engine=ad(metal+'_engine')
    const parts=[ad('rocket_nose_cone')].concat(skin,[fin,tank,tank,fin,fin,engine,fin])
    event.remove({output:ad(name)})
    event.remove({id:ad('nasa_workbench/'+name+'_from_nasa_workbench')})
    event.custom({type:ad('nasa_workbench'),ingredients:parts.map(item=>({item:item})),result:{id:ad(name),count:1}}).id(prefix+'nasa_'+name)
    const counts={};parts.forEach(id=>counts[id]=(counts[id]||0)+1)
    process('assembler','automate_'+name,Object.keys(counts).map(id=>Item.of(id,counts[id])),solder,576*(index+1),ad(name),1380+240*index,eu)
      .notConsumable(ad('nasa_workbench'))
  })
})
