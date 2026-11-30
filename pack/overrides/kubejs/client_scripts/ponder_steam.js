if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  const boiler = 'gtceu:lp_steam_solid_boiler'
  const pipe = 'gtceu:bronze_small_fluid_pipe'
  const drum = 'gtceu:bronze_drum'
  const waterDrum = 'gtceu:wood_drum'
  const turbine = 'gtceu:lv_steam_turbine'
  const assembler = 'gtceu:lv_assembler'
  const mallet = 'gtceu:wood_mallet'

  // One layout for all three scenes: boiler on bricks, water drum on top, pipe east into the steam drum,
  // LV turbine under the drum with its front facing the assembler.
  const boilerPos = [0, 2, 2]
  const waterPos = [0, 3, 2]
  const pipePos = [1, 2, 2]
  const drumPos = [2, 2, 2]
  const turbinePos = [2, 1, 2]
  const machinePos = [3, 1, 2]

  function say(scene, ticks, text, pos) {
    const caption = scene.text(ticks, text, pos)
    scene.idle(ticks + 10)
    return caption
  }
  function base(scene) {
    scene.showBasePlate()
    scene.world.setBlocks([0, 1, 2, 1, 1, 2], 'minecraft:stone_bricks', false)
    scene.world.showSection([0, 1, 2, 1, 1, 2], Facing.DOWN)
    scene.world.setBlock(boilerPos, Block.id(boiler).with('facing', 'north'), false)
    scene.world.showSection(boilerPos, Facing.DOWN)
    scene.idle(20)
  }
  function waterSupply(scene) {
    scene.world.setBlock(waterPos, waterDrum, false)
    scene.world.showSection(waterPos, Facing.DOWN)
  }
  function steamLine(scene) {
    scene.world.setBlock(pipePos, pipe, false)
    scene.world.setBlock(drumPos, drum, false)
    // Bits 4 and 5 connect the pipe west to the boiler and east to the drum.
    scene.world.modifyBlockEntityNBT(pipePos, nbt => nbt.putInt('connections', 48))
    scene.world.showSection([1, 2, 2, 2, 2, 2], Facing.DOWN)
  }
  function consumer(scene) {
    scene.world.setBlock(turbinePos, Block.id(turbine).with('facing', 'east'), false)
    scene.world.showSection(turbinePos, Facing.UP)
    scene.world.setBlock(machinePos, Block.id(assembler).with('facing', 'south'), false)
    scene.world.showSection(machinePos, Facing.WEST)
  }

  function boilerScene(scene) {
    base(scene)
    say(scene, 90, tr('The small bronze solid boiler turns water and fuel into steam. Start with a cold, empty boiler.',
      'Малый бронзовый твердотопливный котёл делает пар из воды и топлива. Начинай с холодного пустого котла.'), [0.5, 2.5, 2.5])
      .attachKeyFrame()

    scene.showControls(70, [0.5, 3, 2.5], PonderPointing.DOWN).rightClick().withItem('minecraft:water_bucket')
    say(scene, 90, tr('Step 1: water. Right-click the boiler with a water bucket, 1000 mB each.',
      'Шаг 1: вода. Нажми ПКМ по котлу ведром воды, каждое даёт 1000 мБ.'), [0.5, 2.5, 2.5])
      .attachKeyFrame()

    waterSupply(scene)
    scene.idle(15)
    scene.showControls(70, [0.5, 4, 2.5], PonderPointing.DOWN).rightClick().withItem(mallet)
    say(scene, 120, tr('For steady water put a wooden drum (16000 mB) on top. Its output is on the bottom: right-click it with the wooden mallet to turn it on.',
      'Для постоянной подачи поставь сверху деревянную бочку на 16000 мБ. Её выход снизу: включи его, нажав ПКМ деревянной киянкой.'), [0.5, 3.5, 2.5])
      .attachKeyFrame()

    scene.showControls(70, [0.5, 3, 2.5], PonderPointing.DOWN).withItem('minecraft:charcoal')
    say(scene, 90, tr('Step 2: fuel. Only now put charcoal or coal into the boiler.',
      'Шаг 2: топливо. Только теперь загружай в котёл древесный или каменный уголь.'), [0.5, 2.5, 2.5])
      .attachKeyFrame()

    say(scene, 120, tr('Never light an empty boiler. If a hot boiler runs dry, the next water it gets makes it explode.',
      'Не разжигай пустой котёл. Если горячий котёл остался без воды, первая же порция воды его взорвёт.'), [0.5, 2.5, 2.5])
      .colored(PonderPalette.RED).attachKeyFrame()

    say(scene, 90, tr('The boiler heats up gradually. Steam appears only after it warms up, so give it time.',
      'Котёл нагревается постепенно. Пар пойдёт только после прогрева, дай ему время.'), [0.5, 2.5, 2.5])

    steamLine(scene)
    scene.idle(15)
    scene.showControls(70, [1.5, 3, 2.5], PonderPointing.DOWN).withItem(pipe)
    say(scene, 110, tr('Take steam from a side face with a bronze fluid pipe and lead it into a bronze drum.',
      'Забирай пар с боковой грани бронзовой жидкостной трубой и веди его в бронзовый барабан.'), [1.5, 2.5, 2.5])
      .colored(PonderPalette.OUTPUT).attachKeyFrame()

    say(scene, 110, tr('Water drum beside the boiler instead of on top? It feeds nothing: its output is only on the bottom.',
      'Бочка с водой стоит сбоку, а не сверху? Она ничего не подаст: её выход только снизу.'), [0.5, 3.5, 2.5])
      .colored(PonderPalette.RED)
  }

  function drumScene(scene) {
    base(scene)
    waterSupply(scene)
    scene.idle(10)
    say(scene, 80, tr('A filled boiler with water on top and fuel inside makes the steam.',
      'Пар даёт котёл с водой сверху и топливом внутри.'), [0.5, 2.5, 2.5])

    steamLine(scene)
    scene.idle(15)
    say(scene, 110, tr('Pipe steam from the boiler side into the bronze drum. It holds 32000 mB.',
      'Проведи трубу от бока котла к бронзовому барабану. В него входит 32000 мБ.'), [2.5, 2.5, 2.5])
      .colored(PonderPalette.INPUT).attachKeyFrame()

    say(scene, 100, tr('Let the drum fill before starting machines. One boiler makes steam slower than a turbine uses it.',
      'Дай барабану наполниться до запуска станков. Один котёл делает пар медленнее, чем его тратит турбина.'), [2.5, 2.5, 2.5])

    scene.world.setBlock(turbinePos, Block.id(turbine).with('facing', 'east'), false)
    scene.world.showSection(turbinePos, Facing.UP)
    scene.idle(15)
    scene.showControls(70, [2.5, 1.5, 2.5], PonderPointing.DOWN).withItem(turbine)
    say(scene, 100, tr('The drum outputs only from the bottom. Put the turbine or the outlet pipe right below it.',
      'Барабан выдаёт пар только вниз. Ставь турбину или отводящую трубу прямо под ним.'), [2.5, 1.5, 2.5])
      .colored(PonderPalette.OUTPUT).attachKeyFrame()

    scene.showControls(70, [2.5, 3, 2.5], PonderPointing.DOWN).rightClick().withItem(mallet)
    say(scene, 100, tr('Right-click the drum with the wooden mallet, without Shift. This turns the output on.',
      'Нажми ПКМ по барабану деревянной киянкой без Shift. Так включается выдача.'), [2.5, 2.5, 2.5])
      .attachKeyFrame()

    say(scene, 110, tr('Turbine idle? Either the drum output is still off, or the consumer stands beside the drum, not under it.',
      'Турбина стоит? Значит, выдача барабана выключена или потребитель стоит сбоку, а не под барабаном.'), [2.5, 2.5, 2.5])
      .colored(PonderPalette.RED).attachKeyFrame()

    say(scene, 90, tr('Keep steam in the bronze drum. The wooden drum is for water only.',
      'Пар держи в бронзовом барабане. Деревянная бочка только для воды.'), [0.5, 3.5, 2.5])
      .colored(PonderPalette.RED)

    say(scene, 110, tr('A full drum of 32000 mB runs the LV turbine for 25 seconds (500 ticks) at 32 EU/t.',
      'Полного барабана на 32000 мБ турбине LV хватит на 25 секунд (500 тиков) при 32 EU/t.'), [2.5, 2.5, 2.5])
      .colored(PonderPalette.GREEN)
  }

  function turbineScene(scene) {
    base(scene)
    waterSupply(scene)
    steamLine(scene)
    scene.idle(15)
    say(scene, 80, tr('Steam comes from the boiler through the bronze drum.',
      'Пар идёт от котла через бронзовый барабан.'), [2.5, 2.5, 2.5])

    scene.world.setBlock(turbinePos, Block.id(turbine).with('facing', 'east'), false)
    scene.world.showSection(turbinePos, Facing.UP)
    scene.idle(15)
    scene.showControls(70, [2.5, 2.2, 2.5], PonderPointing.DOWN).withItem(drum)
    say(scene, 110, tr('Put the LV steam turbine under the drum. One cycle eats 640 mB of steam in 10 ticks, so 64 mB every tick.',
      'Поставь паровую турбину LV под барабан. Один цикл берёт 640 мБ пара за 10 тиков, то есть 64 мБ каждый тик.'), [2.5, 1.5, 2.5])
      .colored(PonderPalette.INPUT).attachKeyFrame()

    say(scene, 80, tr('In return it gives up to 32 EU/t, full LV voltage.',
      'Взамен она выдаёт до 32 EU/t, полное напряжение LV.'), [2.5, 1.5, 2.5])

    scene.world.setBlock(machinePos, Block.id(assembler).with('facing', 'south'), false)
    scene.world.showSection(machinePos, Facing.WEST)
    scene.idle(15)
    scene.showControls(70, [3.5, 2, 2.5], PonderPointing.DOWN).withItem('gtceu:tin_single_cable')
    say(scene, 110, tr('Energy leaves through the front face. Put the machine or a tin cable right against it.',
      'Энергия выходит через переднюю грань. Ставь станок или оловянный кабель вплотную к ней.'), [3.5, 1.5, 2.5])
      .colored(PonderPalette.OUTPUT).attachKeyFrame()

    say(scene, 100, tr('A cable on a side face gets nothing: only the front gives power.',
      'Кабель на боковой грани ничего не получит: питание идёт только с передней.'), [2.5, 1.5, 2.5])
      .colored(PonderPalette.RED).attachKeyFrame()

    say(scene, 100, tr('With nothing drawing power, the turbine fills its own buffer and stops taking steam.',
      'Если энергию никто не забирает, турбина заполнит свой буфер и перестанет брать пар.'), [2.5, 1.5, 2.5])

    say(scene, 130, tr('One small boiler cannot keep up: when the drum is empty the turbine stalls. For steady power build a row of boilers.',
      'Один малый котёл не успевает: когда барабан опустеет, турбина встанет. Для постоянной работы поставь ряд котлов.'), [0.5, 2.5, 2.5])
      .colored(PonderPalette.RED)
  }

  Ponder.registry(event => {
    event.create(boiler).scene('gtibd_steam_boiler', tr('Solid boiler: water first, then fuel', 'Твердотопливный котёл: сначала вода, потом топливо'), boilerScene)
    event.create(drum).scene('gtibd_steam_drum', tr('Bronze drum as a steam buffer', 'Бронзовый барабан как запас пара'), drumScene)
    event.create(turbine).scene('gtibd_steam_turbine', tr('First power from the LV steam turbine', 'Первое питание от паровой турбины LV'), turbineScene)
  })
}
