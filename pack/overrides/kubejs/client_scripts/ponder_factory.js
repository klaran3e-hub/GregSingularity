if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  // Rules and numbers come from server_scripts/final_commissioning.js and the release_*_lot recipes.
  const primary = [0, 1, 0]
  const reserve = [4, 1, 0]
  const primaryLamp = [0, 1, 1]
  const reserveLamp = [4, 1, 1]
  const primaryLabel = [0.5, 2, 0.5]
  const reserveLabel = [4.5, 2, 0.5]
  const lineLabel = [2.5, 3, 3.5]
  const lines = [
    [0, 'gtceu:uv_assembler'],
    [2, 'gtceu:uv_chemical_reactor'],
    [4, 'gtceu:uv_circuit_assembler']
  ]
  const consoleItem = 'gtceu:gregsingularity_final_control_console'
  const key = 'gtceu:gregsingularity_final_start_key'

  function say(scene, ticks, text, pos) {
    const caption = scene.text(ticks, text, pos)
    scene.idle(ticks + 8)
    return caption
  }
  function site(scene) {
    scene.showBasePlate()
    for (const position of [primary, reserve]) {
      scene.world.setBlock(position, 'gtceu:uv_battery_buffer_4x', false)
      scene.world.showSection(position, Facing.DOWN)
    }
    scene.idle(12)
  }
  function machines(scene) {
    for (const [x, machine] of lines) {
      scene.world.setBlock([x, 1, 3], 'minecraft:barrel', false)
      scene.world.setBlock([x, 2, 3], machine, false)
      scene.world.showSection([x, 1, 3, x, 2, 3], Facing.DOWN)
      scene.idle(8)
    }
  }
  function lamps(scene) {
    scene.world.setBlock(primaryLamp, 'minecraft:red_concrete', false)
    scene.world.setBlock(reserveLamp, 'minecraft:red_concrete', false)
    scene.world.showSection(primaryLamp, Facing.DOWN)
    scene.world.showSection(reserveLamp, Facing.DOWN)
  }

  Ponder.registry(event => {
    event.create([consoleItem, key])
      .scene('gtibd_factory_cold_start', tr('Factory cold start', 'Холодный пуск завода'), scene => {
        site(scene)
        say(scene, 110, tr('Work in the Overworld. Place two UV 4x battery buffers. Shift + right-click the first with the console: it becomes the main bank.',
          'Работай в обычном мире. Поставь два накопителя UV 4×. Нажми Shift + ПКМ пультом по первому: он станет основным.'), primaryLabel)
          .attachKeyFrame()
        scene.showControls(70, [0.5, 2, 0.5], PonderPointing.DOWN).rightClick().whileSneaking().withItem(consoleItem)
        scene.idle(10)
        say(scene, 100, tr('The second bank bound the same way becomes the reserve. Wire them so each can be switched on separately.',
          'Второй накопитель, привязанный так же, станет резервом. Разведи питание так, чтобы каждый включался отдельно.'), reserveLabel)

        machines(scene)
        say(scene, 115, tr('Bind the UV assembler, chemical reactor and circuit assembler the same way. All within 48 blocks of the main bank.',
          'Так же привяжи сборщик, химреактор и сборщик схем UV. Все в пределах 48 блоков от основного накопителя.'), lineLabel)
          .attachKeyFrame()
        scene.showControls(70, [2.5, 1.8, 3.5], PonderPointing.DOWN).withItem('minecraft:barrel')
        say(scene, 115, tr('Put a barrel under each machine and turn item auto-output off. The console moves lots into the barrels; import from them into ME.',
          'Поставь бочку под каждый станок и выключи автовывод предметов. Пульт сам перекладывает партии в бочки, импорт в ME делай из них.'), [2.5, 1.5, 3.5])
          .colored(PonderPalette.OUTPUT)
        say(scene, 105, tr('Power the machines only with GT cables from the banks. Take batteries out of the machine slots.',
          'Питай станки только кабелями GT от накопителей. Вынь аккумуляторы из слотов станков.'), lineLabel)

        lamps(scene)
        say(scene, 120, tr('Before the start: both banks off, the main one at 0 EU, the reserve at 3 billion EU or more. Machine buffers empty, outputs free.',
          'Перед пуском: оба накопителя выключены, основной на 0 EU, в резерве от 3 млрд EU. Буферы станков пусты, выходы свободны.'), [2.5, 2, 1.5])
          .attachKeyFrame()
        scene.showControls(70, [0.5, 2, 0.5], PonderPointing.DOWN).rightClick().whileSneaking().withItem(key)
        say(scene, 120, tr('Carry the emergency power module and 16 dispatches from each workshop. Shift + right-click the main bank with the start key.',
          'Возьми модуль аварийного питания и по 16 накладных каждого цеха. Нажми Shift + ПКМ ключом по основному накопителю.'), primaryLabel)
          .attachKeyFrame()

        scene.world.setBlock(reserveLamp, 'minecraft:lime_concrete', true)
        say(scene, 115, tr('Switch on only the reserve and run all three lines. The cold start lasts 120 s; each line must deliver a lot.',
          'Включи только резерв и запусти три линии. Холодный пуск длится 120 с, каждая линия должна выдать партию.'), reserveLabel)
          .colored(PonderPalette.GREEN).attachKeyFrame()

        say(scene, 115, tr('Key refused? Auto-output is on, a battery sits in a machine, the main bank is not empty or the reserve holds under 3 billion EU.',
          'Ключ не срабатывает? Включён автовывод, в станке аккумулятор, основной накопитель не пуст или в резерве меньше 3 млрд EU.'), primaryLabel)
          .colored(PonderPalette.RED).attachKeyFrame()
        say(scene, 110, tr('Timer paused? A foreign power source feeds the lines, or both banks are on at once.',
          'Таймер на паузе? К линиям подключён посторонний источник или включены оба накопителя сразу.'), lineLabel)
          .colored(PonderPalette.RED)
        say(scene, 100, tr('A lot counts only after it lands in the barrel. A full barrel earns nothing.',
          'Партия засчитывается, только когда попала в бочку. Полная бочка ничего не засчитает.'), [2.5, 1.5, 3.5])
          .colored(PonderPalette.RED)
      })

    event.create([consoleItem, key])
      .scene('gs_factory_shift_stages', tr('Factory shift stages', 'Этапы заводской смены'), scene => {
        site(scene)
        machines(scene)
        lamps(scene)
        say(scene, 110, tr('After the cold start the shift runs in stages. Confirm each next stage with Shift + right-click of the key on the main bank.',
          'После холодного пуска смена идёт этапами. Каждый следующий подтверждай ключом: Shift + ПКМ по основному накопителю.'), primaryLabel)
          .attachKeyFrame()
        scene.showControls(70, [0.5, 2, 0.5], PonderPointing.DOWN).rightClick().whileSneaking().withItem(key)
        scene.idle(10)

        scene.world.setBlock(primaryLamp, 'minecraft:lime_concrete', true)
        scene.world.setBlock(reserveLamp, 'minecraft:red_concrete', true)
        say(scene, 120, tr('Grid stage: only the main bank on, reserve off. 2400 s and 32 lots per line. Each run gives 4 lots.',
          'Работа от сети: включён только основной накопитель, резерв выключен. 2400 с и 32 партии на линию. Каждый цикл даёт 4 партии.'), primaryLabel)
          .attachKeyFrame()

        scene.world.setBlock(primaryLamp, 'minecraft:red_concrete', true)
        scene.world.setBlock(reserveLamp, 'minecraft:lime_concrete', true)
        say(scene, 120, tr('Power outage: main off, reserve on. 300 s and 8 lots per line. Charge the reserve to 9 billion EU before you confirm it.',
          'Провал питания: основной выключен, резерв включён. 300 с и 8 партий на линию. До подтверждения заряди резерв до 9 млрд EU.'), reserveLabel)
          .attachKeyFrame()
        say(scene, 120, tr('Then come recovery (1140 s, 24 lots), a second outage (300 s, 8 lots) and a second recovery (1140 s, 24 lots).',
          'Дальше восстановление (1140 с, 24 партии), повторный провал (300 с, 8 партий) и второе восстановление (1140 с, 24 партии).'), [2.5, 2, 1.5])

        scene.world.setBlock(primaryLamp, 'minecraft:lime_concrete', true)
        scene.world.setBlock(reserveLamp, 'minecraft:red_concrete', true)
        say(scene, 120, tr('Joint load, twice: all three lines run together for 120 s, 4 lots each. Stop the machines and clear their outputs first.',
          'Совместная нагрузка, дважды: три линии работают одновременно 120 с, по 4 партии. Перед этим останови станки и освободи выходы.'), lineLabel)
          .attachKeyFrame()

        scene.showControls(70, [0.5, 2, 0.5], PonderPointing.DOWN).rightClick().withItem(consoleItem)
        say(scene, 110, tr('Right-click the main bank with the console, no Shift, to see the stage timer and collect earned records.',
          'Нажми ПКМ пультом по основному накопителю без Shift: увидишь таймер этапа и получишь заработанные протоколы.'), primaryLabel)
          .colored(PonderPalette.GREEN)
        say(scene, 105, tr('Keep inventory space free: a record is not handed out into a full inventory.',
          'Держи место в инвентаре: протокол не выдаётся в полный инвентарь.'), primaryLabel)
          .colored(PonderPalette.RED)
        say(scene, 115, tr('Shift + right-click with the emergency power module resets the shift. Bindings stay, used dispatches are lost.',
          'Shift + ПКМ модулем аварийного питания сбрасывает смену. Привязки сохранятся, сданные накладные пропадут.'), primaryLabel)
          .colored(PonderPalette.RED)
      })
  })
}
