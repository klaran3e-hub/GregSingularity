ServerEvents.tags('item', event => {
  if (!Platform.isLoaded('mae2')) return
  event.removeAll('mae2:p2p_attunements/eu_p2p_tunnel')
  event.removeAll('mae2:p2p_attunements/pattern_p2p_tunnel')
})

ServerEvents.recipes(event => {
  var tierEu = {lv: 30, mv: 120, hv: 480, ev: 1920, iv: 7680, luv: 30720, zpm: 122880, uv: 491520}
  var item = name => 'gtceu:' + name
  var pack = name => global.gsItemId(name)

  function assembly(output, tier, parts, duration, solder, circuit) {
    if (!Item.exists(output)) throw Error('Unknown add-on recipe output: ' + output)
    parts.forEach(part => {
      var ingredient = part.replace(/^\d+x\s+/, '')
      if (!ingredient.startsWith('#') && !Item.exists(ingredient)) {
        throw Error('Unknown ingredient ' + ingredient + ' for ' + output)
      }
    })
    event.remove({output: output})
    var id = 'zero_shift:addons/' + output.replace(':', '/')
    var recipe = event.recipes.gtceu.assembler(id)
    parts.forEach(part => recipe.itemInputs(part))
    if (circuit !== undefined) recipe.circuit(circuit)
    recipe.inputFluids(Fluid.of('gtceu:soldering_alloy', solder || 144))
      .itemOutputs(output).duration(duration).EUt(tierEu[tier])
  }

  function workshop(output, pattern, key) {
    if (!Item.exists(output)) throw Error('Unknown add-on recipe output: ' + output)
    event.remove({output: output})
    event.shaped(output, pattern, key).id('zero_shift:addons/' + output.replace(':', '/'))
  }

  function addonType(type, id) {
    return event.recipes.gtceu[type]('zero_shift:addons/' + id)
  }

  if (Platform.isLoaded('steamadditions')) {
    workshop('steamadditions:steam_foundry', ['FBF', 'HMH', 'PWP'], {
      F: item('bronze_frame'), B: item('double_bronze_plate'), H: item('lp_steam_forge_hammer'),
      M: item('lp_steam_alloy_smelter'), P: item('bronze_normal_fluid_pipe'), W: pack('fired_refractory_liner')
    })
    workshop('steamadditions:steam_separator', ['SFS', 'MHM', 'PBP'], {
      S: item('bronze_rotor'), F: item('bronze_frame'), M: item('lp_steam_macerator'),
      H: item('lp_steam_forge_hammer'), P: item('bronze_normal_fluid_pipe'), B: pack('fired_refractory_liner')
    })
  }

  if (Platform.isLoaded('gtse')) {
    assembly('gtse:steam_ore_washer', 'lv', [
      item('lv_ore_washer'), '2x ' + item('lv_electric_pump'), '8x ' + item('double_bronze_plate'),
      '4x ' + item('bronze_large_fluid_pipe'), '2x #gtceu:circuits/lv'
    ], 620, 288)
    assembly('gtse:steam_mixer', 'lv', [
      item('lv_mixer'), 'steamadditions:steam_foundry', '4x ' + item('bronze_rotor'),
      '2x ' + item('lv_electric_motor'), '8x ' + item('bronze_plate')
    ], 680, 288)
    assembly('gtse:steam_centrifuge', 'hv', [
      'steamadditions:steam_separator', item('hv_centrifuge'), '4x ' + item('stainless_steel_rotor'),
      '4x ' + item('hv_electric_motor'), '4x #gtceu:circuits/hv'
    ], 1200, 864)
    assembly('gtse:steam_void_miner', 'uv', [
      '4x gtse:steam_ore_washer', '4x ' + item('uv_electric_piston'), '4x #gtceu:circuits/uv',
      '16x ' + item('naquadah_alloy_plate'), pack('final_test_load')
    ], 4800, 4608)
    assembly('gtse:iv_processing_array', 'iv', [
      item('iv_machine_hull'), item('assembly_line'), '8x ' + item('ev_robot_arm'),
      '4x #gtceu:circuits/iv', '8x ' + item('double_tungsten_steel_plate')
    ], 1860, 1152)
    assembly('gtse:luv_processing_array', 'luv', [
      'gtse:iv_processing_array', item('luv_machine_hull'), '6x ' + item('luv_robot_arm'),
      '6x #gtceu:circuits/luv', pack('glacio_reference_crystal')
    ], 2580, 1728)
    assembly('gtse:tree_farm', 'ev', [
      'gtse:ev_harvester', item('ev_electric_motor'), item('ev_electric_pump'),
      '8x ' + item('double_titanium_plate'), '4x #gtceu:circuits/ev'
    ], 1360, 864)
    var processorGrades = ['hv', 'ev', 'iv', 'luv', 'zpm', 'uv']
    processorGrades.forEach(grade => {
      var gate = grade === 'hv' ? 'ev' : grade
      var caseId = item(grade + '_machine_hull')
      var sim = 'gtse:' + grade + '_mob_simulator'
      var collector = 'gtse:' + grade + '_nether_collector'
      if (Item.exists(sim)) assembly(sim, gate, [
        caseId, '2x ' + item(gate + '_sensor'), item(gate + '_robot_arm'), '2x #gtceu:circuits/' + gate,
        '4x ' + item('titanium_plate')
      ], 1000, 576)
      if (Item.exists(collector)) assembly(collector, gate, [
        caseId, item(gate + '_electric_pump'), '4x ' + item('double_stainless_steel_plate'),
        '2x #gtceu:circuits/' + gate, '4x ' + item('kanthal_single_wire')
      ], 1140, 864)
    })
    ;['ulv', 'lv', 'mv', 'uhv'].forEach(grade => event.remove({output: 'gtse:' + grade + '_mob_simulator'}))
  }

  if (Platform.isLoaded('gtnn')) {
    event.remove({id: 'gtceu:shapeless/centrifuged_ore_to_dust_neutronium'})
    var dryerStages = [
      ['ev', item('ev_chemical_bath'), 'titanium', 'martian_pressure_liner'],
      ['iv', 'gtnn:ev_dehydrator', 'tungsten_steel', 'venus_thermal_screen'],
      ['luv', 'gtnn:iv_dehydrator', 'rhodium_plated_palladium', 'glacio_reference_crystal'],
      ['zpm', 'gtnn:luv_dehydrator', 'naquadah_alloy', 'zpm_europa_datum']
    ]
    dryerStages.forEach(([grade, base, metal, survey], stage) => {
      assembly('gtnn:' + grade + '_dehydrator', grade, [
        base, item(grade + '_machine_hull'), '2x ' + item(grade + '_electric_pump'),
        '2x ' + item(grade + '_voltage_coil'), '4x ' + item('double_' + metal + '_plate'),
        '2x #gtceu:circuits/' + grade, pack(survey)
      ], 1220 + stage * 360, 576 + stage * 288)
    })
    var orbitalGeneratorStages = [
      ['ev', item('hv_combustion'), 'titanium', 'martian_pressure_liner'],
      ['iv', 'gtnn:ev_rocket_engine', 'tungsten_steel', 'venus_thermal_screen'],
      ['luv', 'gtnn:iv_rocket_engine', 'rhodium_plated_palladium', 'glacio_reference_crystal']
    ]
    orbitalGeneratorStages.forEach(([grade, base, metal, survey], stage) => {
      assembly('gtnn:' + grade + '_rocket_engine', grade, [
        base, '2x ' + item(grade + '_electric_motor'), '2x ' + item(grade + '_electric_pump'),
        '4x ' + item('double_' + metal + '_plate'), '2x ' + item((grade === 'luv' ? 'polybenzimidazole' : metal) + '_normal_fluid_pipe'),
        '2x #gtceu:circuits/' + grade, pack(survey)
      ], 1600 + stage * 520, 864 + stage * 432)
    })
    assembly('gtnn:uv_naquadah_reactor', 'uv', [
      item('uv_machine_hull'), item('uv_field_generator'), '2x gtnn:neutron_sensor',
      '8x ' + item('double_naquadah_alloy_plate'), '4x ' + item('uranium_235_plate'),
      '4x #gtceu:circuits/uv', pack('post_uv_supply_sync_record')
    ], 3200, 2304)
    assembly('gtnn:large_dehydrator', 'zpm', [
      '4x gtnn:zpm_dehydrator', '4x ' + item('zpm_electric_pump'), '6x #gtceu:circuits/zpm',
      '8x ' + item('double_naquadah_alloy_plate'), pack('zpm_europa_datum')
    ], 3000, 2304)
    assembly('gtnn:exxonmobil_chemical_plant', 'uv', [
      'gtnn:large_dehydrator', item('large_chemical_reactor'), '2x gtnn:catalyst_hatch',
      '4x ' + item('uv_electric_pump'), '4x #gtceu:circuits/uv', pack('post_uv_supply_sync_record')
    ], 4200, 3456)
    assembly('gtnn:neutron_activator', 'uv', [
      'gtnn:exxonmobil_chemical_plant', 'gtnn:neutron_sensor', '2x gtnn:uv_neutron_accelerator',
      '4x #gtceu:circuits/uv', '8x ' + item('double_darmstadtium_plate'), pack('distribution_load_fingerprint')
    ], 4600, 4608)
    assembly('gtnn:large_naquadah_reactor', 'uv', [
      '2x gtnn:uv_naquadah_reactor', 'gtnn:neutron_sensor', '4x ' + item('uv_field_generator'),
      '6x #gtceu:circuits/uv', '16x ' + item('double_naquadah_alloy_plate'), pack('final_test_load')
    ], 7200, 6912)
    assembly('gtnn:homemade_bedrock_ore_machine', 'uv', [
      'gtse:steam_void_miner', item('uv_electric_piston'), '4x ' + item('uv_robot_arm'),
      '6x #gtceu:circuits/uv', '8x ' + item('neutronium_plate'), pack('final_test_load')
    ], 6000, 4608)
    assembly('gtnn:component_assembly_line', 'uv', [
      'gtse:luv_processing_array', item('assembly_line'), '8x ' + item('uv_robot_arm'),
      '6x #gtceu:circuits/uv', pack('post_uv_supply_sync_record')
    ], 5600, 4608)
    assembly('gtnn:circuit_assembly_line', 'uv', [
      'gtnn:component_assembly_line', item('uv_circuit_assembler'), '6x ' + item('uv_emitter'),
      '8x #gtceu:circuits/uv', pack('distribution_load_fingerprint')
    ], 5200, 4608)

    var liquid = (name, amount) => Fluid.of(item(name), amount)
    var naquadahFuel = 'naquadah_based_liquid_fuel'
    event.remove({id: 'gtceu:mixer/' + naquadahFuel})
    event.remove({id: 'gtceu:fusion_reactor/' + naquadahFuel + '_excited'})
    event.remove({id: 'gtceu:large_naquadah_reactor/' + naquadahFuel + '_depleted'})

    addonType('chemical_plant', 'gtnn/naquadah_leaching')
      .itemInputs('4x ' + item('enriched_naquadah_dust'))
      .notConsumable(pack('post_uv_supply_sync_record'))
      .inputFluids(liquid('sulfuric_acid', 2400), liquid('hydrofluoric_acid', 1200))
      .outputFluids(liquid('impure_enriched_naquadah_solution', 1600))
      .duration(1500).EUt(tierEu.uv)
    addonType('dehydrator', 'gtnn/naquadah_purification')
      .inputFluids(liquid('impure_enriched_naquadah_solution', 1600))
      .outputFluids(liquid('enriched_naquadah_solution', 1000))
      .duration(1440).EUt(tierEu.zpm)
    addonType('chemical_plant', 'gtnn/naquadah_fuel')
      .itemInputs('2x ' + item('naquadria_dust'))
      .inputFluids(liquid('enriched_naquadah_solution', 1000), liquid('helium_plasma', 1000))
      .outputFluids(liquid(naquadahFuel, 1000))
      .duration(1920).EUt(tierEu.uv)
    var NeutronRange = Java.loadClass('dev.arbor.gtnn.common.recipe.NeutronActivatorCondition')
    addonType('neutron_activator', 'gtnn/naquadah_activation')
      .inputFluids(liquid(naquadahFuel, 1000))
      .outputFluids(liquid(naquadahFuel + '_excited', 1000))
      .addCondition(new NeutronRange(840, 400)).duration(2400)
    addonType('large_naquadah_reactor', 'gtnn/naquadah_generator')
      .inputFluids(liquid(naquadahFuel + '_excited', 1000))
      .outputFluids(liquid(naquadahFuel + '_depleted', 1000))
      .outputEU(491520, 4).duration(4000)
  }

  if (Platform.isLoaded('gtmthings')) {
    // Keep the assembler inputs distinct for each wireless port or control device.
    var wirelessModes = [
      'wireless_energy_receive_cover', '4a_wireless_energy_receive_cover',
      '2a_wireless_energy_input_hatch', '2a_wireless_energy_output_hatch',
      '4a_wireless_energy_input_hatch', '4a_wireless_energy_output_hatch',
      '16a_wireless_energy_input_hatch', '16a_wireless_energy_output_hatch',
      '256a_wireless_laser_source_hatch', '256a_wireless_laser_target_hatch',
      '1024a_wireless_laser_source_hatch', '1024a_wireless_laser_target_hatch',
      '4096a_wireless_laser_source_hatch', '4096a_wireless_laser_target_hatch',
      '16384a_wireless_laser_source_hatch', '16384a_wireless_laser_target_hatch',
      '65536a_wireless_laser_source_hatch', '65536a_wireless_laser_target_hatch',
      'wireless_energy_interface', 'wireless_energy_monitor', 'wireless_energy_terminal'
    ]
    assembly('gtmthings:wireless_energy_binding_tool', 'zpm', [
      item('zpm_sensor'), item('zpm_emitter'), '2x #gtceu:circuits/zpm',
      '4x ' + item('naquadah_alloy_plate'), pack('zpm_europa_datum')
    ], 1800, 1152)
    var registries = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
    for (var key of Array.from(registries.ITEMS.getKeys().toArray())) {
      var id = String(key)
      if (!id.startsWith('gtmthings:')) continue
      var name = id.substring('gtmthings:'.length)
      if (name.startsWith('creative_')) {
        event.remove({output: id})
        continue
      }
      var transfer = name.match(/^(advanced_)?wireless_(fluid|item)_transfer_cover$/)
      if (transfer) {
        var base = transfer[1] ? 'gtmthings:wireless_' + transfer[2] + '_transfer_cover' :
          item(transfer[2] === 'fluid' ? 'uv_electric_pump' : 'uv_conveyor_module')
        assembly(id, 'uv', [
          base, item('uv_sensor'), 'gtmthings:wireless_energy_binding_tool',
          '2x #gtceu:circuits/uv', pack('final_test_load')
        ], transfer[1] ? 3680 : 2400, 2304)
        continue
      }
      var miner = name.match(/^(lv|mv|hv|ev|iv|luv|zpm|uv)_digital_miner$/)
      if (miner) {
        assembly(id, 'uv', ['gtse:steam_void_miner', item(miner[1] + '_machine_hull'),
          item('uv_electric_piston'), '2x #gtceu:circuits/uv', pack('final_test_load')], 3000, 2304)
        continue
      }
      var terminal = name.match(/^wireless_energy_(interface|monitor|terminal)$/)
      var hatch = name.match(/^(lv|mv|hv|ev|iv|luv|zpm|uv|uhv|uev|uiv|uxv|opv)_(?:(\d+)a_)?wireless_(?:energy_|laser_)/)
      if (terminal || hatch) {
        var amps = hatch && hatch[2] ? Number(hatch[2]) : 2
        var large = amps > 16 || name.includes('laser_')
        var grade = hatch ? hatch[1] : 'zpm'
        if (!(grade in tierEu)) {
          event.remove({output: id})
          continue
        }
        var tier = large || grade === 'uv' ? 'uv' : 'zpm'
        var mode = hatch ? name.substring(grade.length + 1) : name
        var circuit = wirelessModes.indexOf(mode) + 1
        if (!circuit) throw Error('Unknown wireless assembler mode: ' + id)
        assembly(id, tier, [
          item(grade + '_machine_hull'), item(tier + '_sensor'), 'gtmthings:wireless_energy_binding_tool',
          '2x #gtceu:circuits/' + tier, pack(large ? 'post_uv_supply_sync_record' : 'zpm_europa_datum')
        ], large ? 2880 : 1440, large ? 2304 : 1152, circuit)
      }
    }
  }

  if (Platform.isLoaded('pccard')) {
    assembly('pccard:card_programmed_circuit', 'mv', [
      'ae2:blank_pattern', 'ae2:calculation_processor', 'gtceu:programmed_circuit',
      item('mv_sensor'), item('polyethylene_plate')
    ], 240)
  }
  if (Platform.isLoaded('ae2netanalyser')) {
    assembly('ae2netanalyser:network_analyser', 'mv', [
      'ae2:calculation_processor', '2x ae2:quartz_fiber', item('mv_sensor'),
      item('mv_battery_buffer_4x'), '2x ' + item('aluminium_plate')
    ], 320)
  }
  if (Platform.isLoaded('ae2_toggleable_view_cell')) {
    assembly('ae2_toggleable_view_cell:toggleable_view_cell', 'mv', [
      'ae2:view_cell', 'ae2:logic_processor', item('mv_emitter'), '2x ' + item('polyethylene_plate')
    ], 240)
  }

  if (Platform.isLoaded('mae2')) {
    assembly('mae2:pattern_p2p_tunnel', 'hv', [
      'ae2:me_p2p_tunnel', 'ae2:pattern_provider', 'ae2:engineering_processor',
      item('hv_sensor'), '2x ' + item('stainless_steel_plate')
    ], 440, 288)
    assembly('mae2:pattern_multi_p2p_tunnel', 'ev', [
      '2x mae2:pattern_p2p_tunnel', 'ae2:interface', item('ev_emitter'), '#gtceu:circuits/ev'
    ], 720, 576)
    assembly('mae2:eu_p2p_tunnel', 'ev', [
      'ae2:me_p2p_tunnel', 'ae2:engineering_processor', item('ev_transformer_1a'),
      '4x ' + item('titanium_plate'), item('ev_sensor')
    ], 680, 432)
    assembly('mae2:eu_multi_p2p_tunnel', 'iv', [
      '2x mae2:eu_p2p_tunnel', item('iv_transformer_1a'), item('iv_emitter'),
      '4x ' + item('tungsten_steel_plate'), '#gtceu:circuits/iv'
    ], 960, 864)
    assembly('mae2:faulty_card', 'hv', [
      'ae2:memory_card', 'ae2:logic_processor', item('hv_sensor'),
      '2x ' + item('electrum_foil'), item('polyvinyl_chloride_plate')
    ], 420, 288)

    var accelerators = [
      [4, 'hv', 'ae2:crafting_accelerator', 'stainless_steel_plate', 'ae2:cell_component_4k'],
      [16, 'ev', 'mae2:4x_crafting_accelerator', 'titanium_plate', 'ae2:cell_component_16k'],
      [64, 'luv', 'mae2:16x_crafting_accelerator', 'rhodium_plated_palladium_plate', 'ae2:cell_component_64k'],
      [256, 'zpm', 'mae2:64x_crafting_accelerator', 'naquadah_alloy_plate', 'ae2:cell_component_256k']
    ]
    accelerators.forEach(([threads, tier, lower, plate, component], index) => {
      assembly('mae2:' + threads + 'x_crafting_accelerator', tier, [
        '4x ' + lower, component, '2x #gtceu:circuits/' + tier,
        '2x ae2:engineering_processor', '4x ' + item(plate)
      ], 400 + index * 440, 288 * (index + 1))
    })
    for (var [kind, part] of [
      ['fe', 'ae2:fe_p2p_tunnel'], ['fluid', 'ae2:fluid_p2p_tunnel'], ['item', 'ae2:item_p2p_tunnel'],
      ['redstone', 'ae2:redstone_p2p_tunnel']
    ]) {
      assembly('mae2:' + kind + '_multi_p2p_tunnel', 'hv', [
        '2x ' + part, item('hv_sensor'), 'ae2:engineering_processor', '4x ' + item('stainless_steel_plate')
      ], 480, 288)
    }
    event.replaceInput({id: 'mae2:cloud_chamber'}, 'minecraft:amethyst_shard', item('silver_foil'))
  }

  if (Platform.isLoaded('ae2wtlib')) {
    for (var purpose of ['access', 'encoding']) {
      assembly('ae2wtlib:wireless_pattern_' + purpose + '_terminal', 'hv', [
        'ae2:pattern_' + purpose + '_terminal', 'ae2:wireless_receiver', 'ae2:dense_energy_cell',
        item('hv_emitter'), '2x ' + item('stainless_steel_plate')
      ], 520, 288)
    }
    assembly('ae2wtlib:magnet_card', 'ev', [
      'ae2:advanced_card', 'ae2:annihilation_plane', item('ev_electromagnetic_separator'),
      '2x ' + item('titanium_plate')
    ], 580, 288)
    assembly('ae2wtlib:quantum_bridge_card', 'uv', [
      'ae2:quantum_link', 'ae2:wireless_receiver', '2x #gtceu:circuits/uv',
      item('uv_sensor'), pack('post_uv_supply_sync_record')
    ], 2400, 2304)
    assembly('ae2wtlib:wireless_universal_terminal', 'ev', [
      'ae2:wireless_crafting_terminal', 'ae2wtlib:wireless_pattern_access_terminal',
      'ae2wtlib:wireless_pattern_encoding_terminal', item('ev_emitter'), '2x #gtceu:circuits/ev'
    ], 900, 576)
  }
  if (Platform.isLoaded('ae2insertexportcard')) {
    for (var [card, bus] of [['insert_card', 'import_bus'], ['export_card', 'export_bus']]) {
      assembly('ae2insertexportcard:' + card, 'ev', [
        'ae2:' + bus, 'ae2:advanced_card', 'ae2:calculation_processor',
        item('ev_sensor'), '2x ' + item('titanium_plate')
      ], 620, 432)
    }
  }

  if (Platform.isLoaded('megacells')) {
    assembly('megacells:accumulation_processor', 'zpm', [
      'megacells:printed_accumulation_processor', 'ae2:printed_silicon', '4x ae2:engineering_processor',
      '#gtceu:circuits/zpm', pack('zpm_europa_datum')
    ], 1600, 1152)
    var cellTiers = [
      ['1m', 'zpm', 'ae2:cell_component_256k', 'naquadah_alloy_plate', 'zpm_europa_datum'],
      ['4m', 'zpm', 'megacells:cell_component_1m', 'naquadah_alloy_plate', 'zpm_europa_datum'],
      ['16m', 'uv', 'megacells:cell_component_4m', 'darmstadtium_plate', 'post_uv_supply_sync_record'],
      ['64m', 'uv', 'megacells:cell_component_16m', 'darmstadtium_plate', 'post_uv_supply_sync_record'],
      ['256m', 'uv', 'megacells:cell_component_64m', 'neutronium_plate', 'distribution_load_fingerprint']
    ]
    cellTiers.forEach(([size, tier, base, plate, supply], index) => {
      assembly('megacells:cell_component_' + size, tier, [
        '3x ' + base, '2x megacells:accumulation_processor', '4x ' + item(plate),
        '2x #gtceu:circuits/' + tier, pack(supply)
      ], 1400 + index * 600, 1152 * (index + 1))
    })
    assembly('megacells:bulk_cell_component', 'uv', [
      'megacells:cell_component_16m', 'ae2:spatial_cell_component_16', 'megacells:accumulation_processor',
      '#gtceu:circuits/uv', pack('post_uv_supply_sync_record')
    ], 3000, 2304)
  }

  if (Platform.isLoaded('craftingstation')) {
    event.remove({output: 'craftingstation:crafting_station'})
    event.shaped('craftingstation:crafting_station', ['PWP', 'JCT', 'PBP'], {
      P: pack('wooden_peg'), W: 'minecraft:crafting_table', J: pack('wooden_joint'),
      C: 'minecraft:chest', T: pack('fibre_cord'), B: item('bronze_plate')
    }).id('zero_shift:addons/craftingstation/station')
    event.remove({output: 'craftingstation:crafting_station_slab'})
    event.shapeless('2x craftingstation:crafting_station_slab', ['craftingstation:crafting_station', '#forge:tools/saws'])
      .id('zero_shift:addons/craftingstation/station_slab')
  }
  if (Platform.isLoaded('xtonesreworked')) {
    event.remove({output: 'xtonesreworked:xtone_tile'})
    event.shaped('8x xtonesreworked:xtone_tile', ['SCS', 'CMC', 'SCS'], {
      S: 'minecraft:stone_bricks', C: pack('sand_temper'), M: pack('clay_mortar')
    }).id('zero_shift:addons/xtonesreworked/tile')
  }
})
