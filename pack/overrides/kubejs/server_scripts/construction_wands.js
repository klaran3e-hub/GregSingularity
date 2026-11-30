ServerEvents.recipes(event => {
  if (!Platform.isLoaded('constructionwand')) return

  const wand = name => 'constructionwand:' + name
  const stone = wand('stone_wand')
  const iron = wand('iron_wand')
  const diamond = wand('diamond_wand')
  const infinity = wand('infinity_wand')
  const angel = wand('core_angel')
  const destruction = wand('core_destruction')
  const prefix = 'zero_shift:construction/'

  for (const output of [stone, iron, diamond, infinity, angel, destruction]) {
    event.remove({ output: output })
  }

  event.shaped(stone, ['GF', 'WS'], {
    G: 'minecraft:gravel', F: 'gtceu:gregsingularity_flint_shard',
    W: 'gtceu:gregsingularity_plant_fibre', S: 'minecraft:stick'
  }).id(prefix + 'stone_wand')

  function assemble(output, inputs, solder, ticks, eu) {
    event.recipes.gtceu.assembler(prefix + output.split(':')[1])
      .itemInputs(inputs).inputFluids(Fluid.of('gtceu:soldering_alloy', solder))
      .itemOutputs(output).duration(ticks).EUt(eu)
  }

  assemble(iron, [stone, '2x gtceu:iron_plate', 'gtceu:lv_electric_piston', '#gtceu:circuits/lv'], 72, 160, 24)
  assemble(diamond, [iron, '2x gtceu:diamond_plate', 'gtceu:hv_electric_piston', '#gtceu:circuits/hv'], 144, 320, 384)
  assemble(infinity, [diamond, '4x gtceu:tungsten_steel_plate', 'gtceu:iv_electric_piston', '#gtceu:circuits/iv'], 288, 640, 6144)
  assemble(angel, ['minecraft:feather', '2x gtceu:aluminium_plate', 'gtceu:mv_sensor', '#gtceu:circuits/mv'], 72, 240, 96)
  assemble(destruction, ['2x gtceu:titanium_plate', 'gtceu:ev_electric_piston', '#gtceu:circuits/ev'], 144, 320, 1536)
})
