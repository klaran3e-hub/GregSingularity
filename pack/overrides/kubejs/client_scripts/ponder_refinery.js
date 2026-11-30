if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  // The pack removes the PneumaticCraft refinery recipes; washed crude is split in the GregTech distillery.
  // Sources: zero_shift:distillery/petrochem/washed_crude_to_*, zero_shift:distillation_tower/petrochem/refinery_four_fractions,
  // zero_shift:chemical_reactor/petrochem/{separate_heavy_fraction,condition_light_fuel,crack_naphtha,finish_diesel}.
  Ponder.registry(event => {
    event.create(['pneumaticcraft:refinery', 'gtceu:mv_distillery']).scene('gtibd_mv_refinery', tr('Splitting washed crude in the MV distillery', 'Перегонка промытой нефти в дистиллятной MV'), scene => {
      const tankIn = [0, 1, 2]
      const pipeIn = [1, 1, 2]
      const still = [2, 1, 2]
      const pipeOut = [3, 1, 2]
      const tankOut = [4, 1, 2]
      const stillLabel = [2.5, 1.6, 2.5]
      const fractions = [
        tr('Circuit 1: 250 mB heavy fuel. It goes to lubricant: 500 mB of it makes 400 mB lubricant and a paraffin cake.',
          'Схема 1: 250 мБ тяжёлой фракции. Из неё делают смазку: 500 мБ дают 400 мБ смазки и парафиновый осадок.'),
        tr('Circuit 2: 250 mB light fuel. Hydrocrack it with hydrogen and a catalyst for dielectric oil and diesel.',
          'Схема 2: 250 мБ лёгкой фракции. Её гидроочищают водородом с катализатором для масла и дизеля.'),
        tr('Circuit 3: 300 mB naphtha. Cracking 400 mB of it gives 300 mB ethylene and an activated carrier.',
          'Схема 3: 300 мБ нафты. Крекинг 400 мБ даёт 300 мБ этилена и активированный носитель.'),
        tr('Circuit 4: 200 mB refinery gas. With 1000 mB hydrocracked light fuel it gives 1200 mB diesel.',
          'Схема 4: 200 мБ нефтяного газа. Вместе с 1000 мБ гидроочищенного топлива он даёт 1200 мБ дизеля.')
      ]

      function showBlock(pos, block) {
        scene.world.setBlock(pos, block, false)
        scene.world.showSection(pos, Facing.DOWN)
      }

      scene.showBasePlate()
      scene.idle(10)
      showBlock(still, Block.id('gtceu:mv_distillery').with('facing', 'south'))
      scene.idle(10)
      scene.text(110, tr('The PneumaticCraft refinery is not used in this pack. Washed crude is split in the GregTech MV distillery.',
        'Нефтеперегонная колонна PneumaticCraft в сборке не используется. Промытую нефть делят в дистиллятной MV GregTech.'), stillLabel)
        .placeNearTarget().attachKeyFrame()
      scene.idle(120)

      showBlock(tankIn, 'gtceu:steel_drum')
      showBlock(pipeIn, 'gtceu:steel_small_fluid_pipe')
      scene.world.modifyBlockEntityNBT(pipeIn, nbt => nbt.putInt('connections', 48))
      scene.showControls(70, [0.5, 2, 2.5], PonderPointing.DOWN).withItem('gtceu:steel_drum')
      scene.text(110, tr('Feed washed crude from a drum. One cycle takes 1000 mB: 9 s (180 ticks) at 96 EU/t, so MV power.',
        'Подавай промытую нефть из бочки. Один цикл берёт 1000 мБ: 9 с (180 тиков) при 96 EU/t, то есть питание MV.'), [1.5, 1.5, 2.5])
        .colored(PonderPalette.INPUT).placeNearTarget().attachKeyFrame()
      scene.idle(120)

      scene.showControls(70, [2.5, 2, 2.5], PonderPointing.DOWN).withItem('gtceu:programmed_circuit')
      scene.text(100, tr('The programmed circuit in the machine picks which single fraction comes out.',
        'Программная схема в станке выбирает, какая одна фракция выйдет.'), stillLabel)
        .placeNearTarget().attachKeyFrame()
      scene.idle(110)

      showBlock(pipeOut, 'gtceu:steel_small_fluid_pipe')
      scene.world.modifyBlockEntityNBT(pipeOut, nbt => nbt.putInt('connections', 48))
      showBlock(tankOut, 'gtceu:steel_drum')
      scene.text(100, tr('Set the output side toward the outlet pipe and turn on fluid auto-output.',
        'Назначь выходом сторону с отводящей трубой и включи автовывод жидкостей.'), [3.5, 1.5, 2.5])
        .colored(PonderPalette.OUTPUT).placeNearTarget().attachKeyFrame()
      scene.idle(110)

      fractions.forEach(description => {
        scene.text(120, description, [4.5, 1.6, 2.5])
          .colored(PonderPalette.OUTPUT).placeNearTarget().attachKeyFrame()
        scene.idle(130)
      })

      scene.text(110, tr('Wrong fraction in the tank? Check the circuit number before you start the line.',
        'В баке не та фракция? Проверь номер схемы до запуска линии.'), stillLabel)
        .colored(PonderPalette.RED).placeNearTarget().attachKeyFrame()
      scene.idle(120)
      scene.text(100, tr('Output tank full: the distillery stops. Give every fraction its own pipe and tank.',
        'Выходной бак полон: дистиллятная встанет. Каждой фракции нужна своя труба и бак.'), [4.5, 1.6, 2.5])
        .colored(PonderPalette.RED).placeNearTarget()
      scene.idle(110)
      scene.text(130, tr('Later the distillation tower splits all four at once: 1000 mB in 12 s (240 ticks) at 120 EU/t. Check its layout in the JEI multiblock preview.',
        'Позже дистилляционная колонна делит все четыре сразу: 1000 мБ за 12 с (240 тиков) при 120 EU/t. Схему смотри в превью мультиблока JEI.'), stillLabel)
        .colored(PonderPalette.GREEN).placeNearTarget()
      scene.idle(140)
    })
  })
}
