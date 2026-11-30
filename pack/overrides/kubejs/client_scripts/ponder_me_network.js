if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  // Sources: server_scripts/ae2_progression.js (zero_shift:me/* assembler recipes, MV converter), Список модов.md
  // (storage and channels at MV), gtceu.yaml nativeEUToFE: false, GTCEu energy converter tooltip (starts as FE converter).
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    function say(scene, ticks, text, at, color) {
      let caption = scene.text(ticks, text, at)
      if (color) caption = caption.colored(color)
      caption.placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 10)
    }
    function place(scene, pos, block, from) {
      scene.world.setBlock(pos, block, false)
      scene.world.showSection(pos, from || Facing.DOWN)
      scene.idle(15)
    }
    const top = pos => [pos[0] + 0.5, pos[1] + 1, pos[2] + 0.5]

    event.create(['ae2:controller', 'ae2:energy_acceptor', 'gtceu:mv_1a_energy_converter'])
      .scene('gs_me_network_power', tr('ME network: power, controller and channels', 'Сеть ME: питание, контроллер и каналы'), scene => {
        scene.showBasePlate()
        scene.idle(10)
        const converter = [0, 1, 2], acceptor = [1, 1, 2], controller = [2, 1, 2], drive = [3, 1, 2]

        say(scene, 120, tr('ME storage and channels open at MV. Every block in this scene comes from the MV assembler at 120 EU/t.',
          'Хранилище ME и каналы открываются на MV. Все блоки этой сцены делаются в сборщике MV при 120 EU/t.'), [2.5, 1, 2.5])

        place(scene, converter, Block.id('gtceu:mv_1a_energy_converter').with('facing', 'east'))
        say(scene, 130, tr('AE2 runs on FE, and GregTech cables do not feed it directly. Put an MV 1A energy converter on your MV line.',
          'AE2 работает на FE, а кабели GregTech его напрямую не питают. Поставь энергопреобразователь MV 1A на линию MV.'), top(converter))
        scene.showControls(70, top(converter), PonderPointing.DOWN).rightClick().withItem('gtceu:rubber_mallet')
        say(scene, 130, tr('A new converter turns FE into EU. Right-click it with a soft mallet so it turns EU into FE.',
          'Новый преобразователь переводит FE в EU. Нажми по нему ПКМ мягким молотком, чтобы он переводил EU в FE.'), top(converter))
        say(scene, 110, tr('The AE2 network stays dark? The converter is probably still in FE to EU mode.',
          'Сеть AE2 не включается? Скорее всего, преобразователь всё ещё в режиме FE в EU.'), top(converter), PonderPalette.RED)

        place(scene, acceptor, 'ae2:energy_acceptor', Facing.WEST)
        say(scene, 110, tr('The energy acceptor takes FE from the converter output and powers the whole network.',
          'Энергоприёмник берёт FE с выхода преобразователя и питает всю сеть.'), top(acceptor))

        place(scene, controller, 'ae2:controller', Facing.WEST)
        say(scene, 130, tr('The ME controller: 2 engineering and 2 calculation processors, piezo laminate and sky stone. 62 s at 120 EU/t.',
          'Контроллер ME: 2 инженерных и 2 вычислительных процессора, пьезоламинат и небесный камень. 62 с при 120 EU/t.'), top(controller))
        say(scene, 140, tr('Each controller face sends 32 channels. Glass, covered and smart cables carry 8, dense cables carry 32.',
          'Каждая грань контроллера даёт 32 канала. Стеклянный, изолированный и умный кабель несут 8 каналов, плотный кабель 32.'), top(controller))

        place(scene, drive, 'ae2:drive', Facing.WEST)
        scene.showControls(70, top(drive), PonderPointing.DOWN).withItem('ae2:fluix_smart_cable')
        say(scene, 130, tr('Drives, terminals, buses, interfaces and pattern providers each use one channel. Cables and the acceptor use none.',
          'Приводы, терминалы, шины, интерфейсы и поставщики шаблонов занимают по одному каналу. Кабели и энергоприёмник каналов не занимают.'), top(drive))
        say(scene, 130, tr('A ninth device on a normal cable gets no channel and goes dark. Smart cables show the used channels as lit lines.',
          'Девятое устройство на обычном кабеле останется без канала и погаснет. Умный кабель показывает занятые каналы светящимися полосками.'), top(drive), PonderPalette.RED)
        say(scene, 120, tr('Two separate controllers on one network conflict and switch it off. Keep one controller block group per network.',
          'Два отдельных контроллера в одной сети конфликтуют и выключают её. Держи в сети одну группу блоков контроллера.'), top(controller), PonderPalette.RED)
      })

    event.create(['ae2:drive', 'ae2:storage_bus', 'ae2:interface'])
      .scene('gs_me_network_storage', tr('ME storage: drive, storage bus and interface', 'Хранение ME: привод, шина хранения и интерфейс'), scene => {
        scene.showBasePlate()
        scene.idle(10)
        const controller = [2, 1, 2], drive = [1, 1, 2], drawers = [3, 1, 3], iface = [3, 1, 1], machine = [4, 1, 1]
        place(scene, controller, 'ae2:controller')
        place(scene, drive, 'ae2:drive', Facing.EAST)
        say(scene, 120, tr('The drive holds up to 10 storage cells. It is built at MV: 56 s at 120 EU/t.',
          'Привод вмещает до 10 ячеек хранения. Собирается на MV: 56 с при 120 EU/t.'), top(drive))
        scene.showControls(70, top(drive), PonderPointing.DOWN).withItem('ae2:item_storage_cell_1k')
        say(scene, 120, tr('Put in an item cell for items and a fluid cell for fluids. Each kind goes only into its own cell.',
          'Вставь предметную ячейку для предметов и жидкостную для жидкостей. Каждый вид идёт только в свою ячейку.'), top(drive))
        say(scene, 110, tr('No fluid cell: fluids from machines have nowhere to go and the import stops.',
          'Нет жидкостной ячейки: жидкостям из станков некуда идти, и импорт останавливается.'), top(drive), PonderPalette.RED)

        place(scene, drawers, 'storagedrawers:controller', Facing.NORTH)
        scene.showControls(70, top(drawers), PonderPointing.DOWN).withItem('ae2:storage_bus')
        say(scene, 140, tr('A storage bus on a drawer controller adds all its drawers to the network. Set its priority higher so incoming bulk goes to the drawers first.',
          'Шина хранения на контроллере ящиков добавляет все его ящики в сеть. Поставь ей приоритет выше, чтобы поток материалов сначала шёл в ящики.'), top(drawers))

        place(scene, iface, 'ae2:interface', Facing.SOUTH)
        place(scene, machine, Block.id('gtceu:mv_assembler').with('facing', 'south'), Facing.WEST)
        say(scene, 140, tr('An interface keeps a set stock in its slots for pipes and other blocks to pull. Anything piped into it goes into ME storage.',
          'Интерфейс держит в слотах заданный запас, который забирают трубы и другие блоки. Всё, что в него подают трубой, уходит в хранилище ME.'), top(iface))
        scene.showControls(70, top(machine), PonderPointing.DOWN).withItem('ae2:export_bus')
        say(scene, 130, tr('GregTech machines do not pull from neighbours. To feed one from ME, put an export bus on it and set a filter.',
          'Станки GregTech ничего не забирают от соседей сами. Чтобы подавать в станок из ME, поставь на него шину экспорта с фильтром.'), top(machine), PonderPalette.RED)
        say(scene, 130, tr('For ordered batches use a pattern provider instead: it sends one full recipe set per order. Its own scene shows how.',
          'Для партий по заказу ставь поставщик шаблонов: он отправляет полный набор по рецепту на каждый заказ. Это показано в его отдельной сцене.'), top(iface))
        say(scene, 120, tr('Autocrafting grows at HV: crafting storage from 4k up and crafting accelerators need 480 EU/t.',
          'Автокрафт расширяется на HV: хранилища крафта от 4k и ускорители крафта требуют 480 EU/t.'), top(controller), PonderPalette.GREEN)
      })
  })
}
