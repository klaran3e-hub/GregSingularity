StartupEvents.registry('item', event => {
  const materials = [
    'flint_shard',
    'plant_fibre',
    'washed_fibre',
    'fibre_cord',
    'tool_binding',
    'tool_handle',
    'rough_slat',
    'wooden_peg',
    'workbench_frame',
    'workbench_top',
    'pick_head',
    'axe_head',
    'sand_temper',
    'wet_lining',
    'fired_lining',
    'unfired_crucible',
    'fired_crucible',
    'kiln_grate',
    'copper_grit',
    'washed_copper_grit',
    'copper_charge',
    'copper_strap',
    'iron_grit',
    'washed_iron_grit',
    'iron_charge',
    'iron_bloom',
    'iron_rivet',
    'hand_forged_plate',
    'tin_grit',
    'washed_tin_grit',
    'tin_charge',
    'gold_grit',
    'washed_gold_grit',
    'gold_charge',
    'bronze_charge',
    'ore_tailings',
    'wooden_joint',
    'iron_hinge',
    'stone_chisel',
    'clay_mortar',
    'abrasive_paste',
    'glass_batch',
    'wheel_segment',
    'shaft_bushing',
    'gear_rim',
    'saw_teeth',
    'saw_blade',
    'woven_drive_belt',
    'sealed_boiler_joint',
    'stamped_bronze_blank',
    'insulating_gum',
    'impregnated_fibre',
    'pressed_insulation',
    'tarred_cloth',
    'tin_wire_blank',
    'copper_contact_strip',
    'circuit_laminate',
    'carbon_resistor_core',
    'glass_tube_blank',
    'tin_solder_preform',
    'bench_soldering_iron',
    'wound_stator',
    'magnetic_armature',
    'turbine_rotor_blank',
    'balanced_turbine_rotor',
    'fireclay_charge',
    'coke_brick_blank',
    'refractory_brick_blank',
    'coking_charge',
    'lime_flux',
    'steel_furnace_charge',
    'steel_press_blank',
    'pressed_steel_frame',
    'iron_pressure_slug',
    'furnace_lining_insert',
    'nickel_concentrate',
    'heater_alloy_charge',
    'heater_ribbon',
    'washed_bauxite',
    'alumina_charge',
    'hot_aluminium_billet',
    'pressure_gasket',
    'phenolic_preform',
    'sealed_mv_module',
    'mv_rotor_core',
    'seismic_probe',
    'drill_seal_head',
    'strainer_mesh',
    'oil_wash_cartridge',
    'spent_oil_cartridge',
    'drum_liner',
    'refinery_tray',
    'heat_exchange_core',
    'cracking_catalyst',
    'activated_carrier',
    'sample_ampoule',
    'washed_oil_sample',
    'heavy_fuel_sample',
    'light_fuel_sample',
    'naphtha_sample',
    'refinery_gas_sample',
    'diesel_sample',
    'paraffin_cake',
    'polymer_seal_preform',
    'chemical_grade_seal',
    'process_commissioning_kit'
  ]

  materials.forEach(id => {
    const item = event.create(global.gsItemId(id)).texture('kubejs:item/' + id)
    if (id === 'stone_chisel') item.maxDamage(32)
    if (id === 'bench_soldering_iron') item.maxDamage(24)
    if (id === 'seismic_probe') item.maxDamage(24)
  })

  // Legacy registry entries keep v0.0.1 stacks readable until they can be exchanged.
  event.create(global.gsItemId('flint_knife')).maxDamage(24).texture('kubejs:item/flint_knife')
  event.create(global.gsItemId('unfired_clay_bucket'))
    .texture('minecraft:item/bucket').color(0, 0xb8a18b)
  event.create(global.gsItemId('clay_bucket')).maxStackSize(1)
    .texture('minecraft:item/bucket').color(0, 0xd48761)
  event.create(global.gsItemId('clay_water_bucket')).maxStackSize(1)
    .texture('layer0', 'minecraft:item/bucket').color(0, 0xd48761)
    .texture('layer1', 'kubejs:item/clay_bucket_water_surface')
  event.create(global.gsItemId('stone_hammer')).maxDamage(48).texture('kubejs:item/stone_hammer')
  event.create(global.gsItemId('fire_drill')).maxDamage(16).texture('kubejs:item/fire_drill')
  event.create(global.gsItemId('flint_pickaxe'), 'pickaxe').tier('stone').maxDamage(52).texture('kubejs:item/flint_pickaxe')
  event.create(global.gsItemId('flint_axe'), 'axe').tier('stone').maxDamage(48).texture('kubejs:item/flint_axe')
})
