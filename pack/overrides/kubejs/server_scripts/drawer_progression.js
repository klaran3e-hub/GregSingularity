ServerEvents.recipes(event => {
  const d = name => 'storagedrawers:' + name
  const gt = name => 'gtceu:' + name
  const ks = name => global.gsItemId(name)
  const prefix = 'zero_shift:drawers/'
  const rivet = ks('iron_rivet')
  const blank = ks('drawer_runner_blank')
  const slide = ks('drawer_slide')
  const carrier = ks('drawer_cartridge')
  const selector = ks('drawer_selector')
  const peg = ks('wooden_peg')
  const joint = ks('wooden_joint')
  const hinge = ks('iron_hinge')
  const frame = ks('pressed_steel_frame')
  const seal = ks('chemical_grade_seal')
  const lv = gt('basic_electronic_circuit')
  const mv = gt('good_electronic_circuit')
  const hv = gt('advanced_integrated_circuit')
  const template = d('upgrade_template')
  const oak = d('oak_full_drawers_1')

  for (const type of ['crafting_shaped', 'crafting_shapeless']) {
    event.remove({ mod: 'storagedrawers', type: 'minecraft:' + type })
  }

  function shaped(id, output, rows, keys) {
    event.shaped(output, rows, keys).id(prefix + id)
  }
  function workshop(id, items) {
    event.shapeless(d(id), items).id(prefix + id)
  }
  function assemble(id, items, power, ticks) {
    const recipe = event.recipes.gtceu.assembler(prefix + id)
    items.forEach(item => recipe.itemInputs(item))
    return recipe.itemOutputs(d(id)).EUt(power).duration(ticks)
  }

  shaped('runner_blank', blank, ['IRI', 'ABA', 'IRI'], {
    I: ks('hand_forged_plate'), R: rivet, A: ks('abrasive_paste'), B: ks('shaft_bushing')
  })
  global.fieldworkProcess(event, prefix + 'press_slides', 'forge_hammer', { ingredients: [{ item: blank }], results: [{ item: slide, count: 2 }]
  }, 4)
  shaped('cartridge', carrier, ['PSP', 'FCF', 'PHP'], {
    P: peg, S: slide, F: '#minecraft:planks', C: ks('fibre_cord'), H: hinge
  })

  const woods = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'bamboo', 'crimson', 'warped']
  const layouts = [
    ['1', ['WWW', 'PJP', 'WWW']],
    ['2', ['WPW', 'J J', 'WWW']],
    ['4', ['WPW', 'JPJ', 'WPW']]
  ]
  woods.forEach(wood => {
    ;[['full', '_planks'], ['half', '_slab']].forEach(([size, panel]) => {
      layouts.forEach(([compartments, pattern]) => {
        const id = wood + '_' + size + '_drawers_' + compartments
        shaped(id, d(id), pattern, { W: 'minecraft:' + wood + panel, P: peg, J: joint })
      })
    })
    shaped(wood + '_trim', '4x ' + d(wood + '_trim'), ['WPW', 'PJP', 'WPW'], {
      W: 'minecraft:' + wood + '_planks', P: peg, J: joint
    })
  })

  shaped('upgrade_template', template, [' P ', 'RJR', ' P '], { P: '#minecraft:planks', J: joint, R: rivet })
  shaped('drawer_key', d('drawer_key'), [' G ', ' R ', ' P '], {
    G: gt('bronze_plate'), R: rivet, P: ks('tool_handle')
  })
  shaped('framing_table', d('framing_table'), [' B ', 'JWJ', ' F '], {
    B: ks('saw_blade'), W: oak, J: joint, F: ks('workbench_frame')
  })
  workshop('detached_drawer', [oak, hinge, gt('bronze_plate')])
  workshop('drawer_puller', [d('drawer_key'), gt('lv_electric_motor'), gt('steel_plate')])
  const keys = [
    ['quantify_key', ks('copper_contact_strip')], ['shroud_key', ks('pressed_insulation')],
    ['priority_key', lv], ['suspend_key', gt('lv_conveyor_module')], ['connection_key', gt('lv_electric_motor')],
    ['personal_key', ks('sealed_mv_module')], ['keybutton_drawer', d('drawer_key')],
    ['keybutton_concealment', d('shroud_key')], ['keybutton_quantify', d('quantify_key')]
  ]
  keys.forEach(([id, part]) => workshop(id, [d('drawer_key'), part, rivet]))

  event.recipes.gtceu.assembler(prefix + 'selector')
    .itemInputs('2x ' + mv, '2x ' + carrier, '2x ' + ks('copper_contact_strip'), frame, seal)
    .inputFluids(Fluid.of(gt('lubricant'), 180)).itemOutputs(selector).EUt(96).duration(580)
  shaped('controller', d('controller'), ['BHB', 'DCD', 'BSB'], {
    B: gt('bronze_plate'), H: hinge, D: oak, C: carrier, S: slide
  })
  assemble('controller_slave', [d('controller'), d('connection_key'), gt('mv_conveyor_module'), seal], 96, 440)
  ;['full', 'half'].forEach(size => {
    const base = d('oak_' + size + '_drawers_2')
    const family = 'compacting_' + (size === 'half' ? 'half_' : '') + 'drawers_'
    assemble(family + '2', [base, selector, gt('mv_electric_piston'), frame], 96, 520)
    assemble(family + '3', [d(family + '2'), selector, gt('mv_electric_piston'), seal], 120, 640)
  })

  const materials = [
    ['copper', gt('copper_plate'), 24, joint], ['iron', gt('iron_plate'), 24, gt('bronze_plate')],
    ['gold', gt('gold_plate'), 96, mv], ['emerald', 'minecraft:emerald', 96, mv],
    ['diamond', 'minecraft:diamond', 480, hv], ['obsidian', 'minecraft:obsidian', 480, hv],
    ['netherite', gt('titanium_plate'), 1920, ks('ev_commissioning_report')]
  ]
  let previous = template
  materials.forEach(([name, material, power, control]) => {
    const id = name + '_storage_upgrade'
    if (name === 'netherite') {
      assemble(id, [previous, '2x ' + material, control, 'minecraft:netherite_ingot'], power, 360 + power)
    } else {
      shaped(id, d(id), ['MM', 'PC'], { M: material, P: previous, C: control })
    }
    previous = d(id)
  })
  const upgrades = [
    ['one_stack_upgrade', [carrier, slide, rivet], 24],
    ['redstone_upgrade', [lv, ks('copper_contact_strip'), 'minecraft:redstone'], 24],
    ['min_redstone_upgrade', [d('redstone_upgrade'), gt('lv_electric_motor'), slide], 24],
    ['max_redstone_upgrade', [d('redstone_upgrade'), gt('lv_conveyor_module'), slide], 24],
    ['fill_level_upgrade', [d('redstone_upgrade'), ks('glass_tube_blank'), lv], 24],
    ['illumination_upgrade', [d('fill_level_upgrade'), gt('vacuum_tube'), 'minecraft:glass_pane'], 24],
    ['portability_upgrade', [d('one_stack_upgrade'), gt('bronze_plate'), slide], 24],
    ['hopper_upgrade', ['minecraft:hopper', gt('lv_conveyor_module'), carrier], 24],
    ['balance_fill_upgrade', [d('fill_level_upgrade'), selector, gt('mv_conveyor_module')], 96],
    ['conversion_upgrade', [d('compacting_drawers_3'), selector, gt('mv_electric_piston')], 120],
    ['void_upgrade', [gt('hv_electric_piston'), '2x minecraft:obsidian', ks('hv_arc_shield')], 480],
    ['remote_upgrade', [d('controller_slave'), gt('hv_emitter'), hv], 480],
    ['remote_group_upgrade', [d('remote_upgrade'), '2x ' + selector, '2x ' + hv], 480]
  ]
  upgrades.forEach(([id, items, power]) => {
    if (id === 'remote_group_upgrade') assemble(id, [template].concat(items), power, 280 + power)
    else workshop(id, [template].concat(items))
  })

  ;[
    ['pull', 'conveyor_module'], ['push', 'electric_piston'], ['magnet', 'electric_motor']
  ].forEach(([functionName, drive]) => {
    const id = functionName + '_upgrade'
    workshop(id, [d('hopper_upgrade'), gt('lv_' + drive), ks('magnetic_armature')])
    workshop(id + '_2', [d(id), gt('mv_' + drive), frame])
    assemble(id + '_3', [d(id + '_2'), hv, gt('hv_' + drive), ks('hv_arc_shield')], 480, 640)
  })
})
