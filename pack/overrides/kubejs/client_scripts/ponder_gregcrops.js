if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  // Sources: GregCrops sources (CropBed crossing/spreading/weeds, CropAnalyzerItem 900 EU per scan, CropMachine and
  // CropMachineKind: radius 5 + 2 per tier, 2 blocks up and down, 32000 mB water per tier, 100-tick cycle at 2 x V EU),
  // server_scripts/gregcrops_progression.js and the catalog recipes for crop sticks, the analyzer and the LV manager.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const crop = id => 'gtibdcrops:' + id
    function say(scene, ticks, text, at, color) {
      let caption = scene.text(ticks, text, at)
      if (color) caption = caption.colored(color)
      caption.placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 10)
    }
    const top = pos => [pos[0] + 0.5, pos[1] + 0.6, pos[2] + 0.5]
    const plant = (id, age) => Block.id(crop(id)).with('age', String(age))

    event.create([crop('crop_stick'), crop('crop_analyzer'), crop('weeding_trowel')])
      .scene('gs_crops_breeding', tr('Crop sticks, crossing and the analyzer', 'Жерди, скрещивание и анализатор'), scene => {
        scene.showBasePlate()
        scene.idle(10)
        const left = [1, 2, 2], middle = [2, 2, 2], right = [3, 2, 2]
        scene.world.setBlocks([1, 1, 2, 3, 1, 2], Block.id('minecraft:farmland').with('moisture', '7'), false)
        scene.world.setBlock([2, 1, 3], 'minecraft:water', false)
        scene.world.showSection([1, 1, 2, 3, 1, 3], Facing.DOWN)
        scene.idle(15)

        scene.world.setBlock(left, crop('crop_stick'), false)
        scene.world.setBlock(right, crop('crop_stick'), false)
        scene.world.showSection(left, Facing.DOWN)
        scene.world.showSection(right, Facing.DOWN)
        scene.idle(15)
        say(scene, 130, tr('Crop sticks: treated wood rods and fibre cord, 2 per craft. Place them on wet farmland and plant a seed or a seed bag on them.',
          'Жерди: пропитанные деревянные стержни и волокнистый шнур, 2 штуки за крафт. Ставь их на влажную пашню и сажай на них семя или пакет семян.'), top(left))
        scene.world.setBlock(left, plant('wheat_crop', 2), false)
        scene.world.setBlock(right, plant('carrots_crop', 2), false)
        scene.idle(20)
        scene.world.setBlock(left, plant('wheat_crop', 7), false)
        scene.world.setBlock(right, plant('carrots_crop', 7), false)
        scene.idle(10)
        say(scene, 120, tr('Plants need light, moisture and nutrients. Some resource crops also need a matching block under the farmland.',
          'Растениям нужны свет, влага и питательные вещества. Некоторым ресурсным культурам ещё нужен подходящий блок под пашней.'), top(right))

        scene.world.setBlock(middle, Block.id(crop('crop_stick')).with('crossing_base', 'true'), false)
        scene.world.showSection(middle, Facing.DOWN)
        scene.idle(15)
        scene.showControls(70, top(middle), PonderPointing.DOWN).rightClick().withItem(crop('crop_stick'))
        say(scene, 140, tr('To cross, put sticks on the empty block between grown parents, then click them again with more sticks. Double sticks wait for a cross.',
          'Для скрещивания поставь жерди на пустой блок между взрослыми родителями и ещё раз нажми по ним жердями. Двойные жерди ждут скрещивания.'), top(middle))
        say(scene, 140, tr('A new plant appears on the double sticks. Each gene is the rounded-down average of the parents plus a random change from -2 to +2.',
          'На двойных жердях вырастет новое растение. Каждый ген равен среднему родителей с округлением вниз плюс случайное изменение от -2 до +2.'), top(middle))
        say(scene, 130, tr('Double sticks that touch only one other crop stick just copy that plant. For a cross they need two grown neighbours.',
          'Двойные жерди, которые касаются только одних соседних жердей, просто копируют это растение. Для скрещивания нужны два взрослых соседа.'), top(middle), PonderPalette.RED)
        scene.world.setBlock(middle, plant('wheat_crop', 0), true)
        scene.idle(15)

        scene.showControls(70, top(left), PonderPointing.DOWN).rightClick().withItem(crop('crop_analyzer'))
        say(scene, 140, tr('The analyzer is an MV electric tool from the LV assembler, 42 s at 28 EU/t. Each click on a plant costs 900 EU and shows its age, water, nutrients and Weed-EX.',
          'Анализатор: электрический инструмент MV из сборщика LV, 42 с при 28 EU/t. Каждый щелчок по растению стоит 900 EU и показывает возраст, воду, питание и Weed-EX.'), top(left))
        say(scene, 120, tr('Right-click in the air to open it and scan seed bags. Successive scans reveal Growth, Gain and Resistance. Replant the best seeds.',
          'Нажми ПКМ в воздух, чтобы открыть его и сканировать пакеты семян. Повторные сканы раскрывают рост, урожайность и стойкость. Пересаживай лучшие семена.'), top(left))
        say(scene, 140, tr('Empty sticks grow weeds, and weeds spread to their neighbours. Plant every stick, protect it with Weed-EX, or clear weeds with the weeding trowel.',
          'На пустых жердях растут сорняки, и они расползаются на соседей. Засаживай все жерди, защищай их Weed-EX или выпалывай сорняки садовым совком.'), top(middle), PonderPalette.RED)
      })

    const managers = ['lv', 'mv', 'hv', 'ev', 'iv', 'luv', 'zpm', 'uv'].map(tier => crop(tier + '_crop_manager'))
    event.create(managers).scene('gs_crops_manager', tr('Crop Managers LV to UV', 'Сборщики урожая от LV до UV'), scene => {
      scene.showBasePlate()
      scene.idle(10)
      const machine = [2, 2, 2]
      scene.world.setBlocks([0, 1, 0, 4, 1, 4], Block.id('minecraft:farmland').with('moisture', '7'), false)
      scene.world.setBlock([2, 1, 2], 'minecraft:stone_bricks', false)
      scene.world.showSection([0, 1, 0, 4, 1, 4], Facing.DOWN)
      scene.idle(15)
      scene.world.setBlocks([0, 2, 0, 4, 2, 0], plant('wheat_crop', 7), false)
      scene.world.setBlocks([0, 2, 4, 4, 2, 4], plant('carrots_crop', 7), false)
      scene.world.setBlocks([0, 2, 1, 0, 2, 3], plant('wheat_crop', 7), false)
      scene.world.setBlocks([4, 2, 1, 4, 2, 3], plant('carrots_crop', 7), false)
      scene.world.showSection([0, 2, 0, 4, 2, 4], Facing.DOWN)
      scene.idle(15)
      scene.world.setBlock(machine, crop('lv_crop_manager'), false)
      scene.world.showSection(machine, Facing.DOWN)
      scene.idle(15)

      say(scene, 140, tr('The LV Crop Manager: assembler, 50 s at 28 EU/t, with 4 crop sticks and 500 mB creosote. Each next tier is built from the previous manager.',
        'Сборщик урожая LV: сборщик, 50 с при 28 EU/t, с 4 жердями и 500 мБ креозота. Каждый следующий тир собирается из предыдущего сборщика.'), top(machine))
      say(scene, 140, tr('It works a square centred on itself, two blocks up and down: LV 11 × 11, MV 15 × 15, HV 19 × 19, EV 23 × 23.',
        'Он обслуживает квадрат с центром в себе на два блока выше и ниже: LV 11 × 11, MV 15 × 15, HV 19 × 19, EV 23 × 23.'), top(machine))
      say(scene, 120, tr('IV 27 × 27, LuV 31 × 31, ZPM 35 × 35, UV 39 × 39.',
        'IV 27 × 27, LuV 31 × 31, ZPM 35 × 35, UV 39 × 39.'), top(machine))
      say(scene, 140, tr('Feed it EU at its tier voltage, 1 A. Every 5 s it makes one pass and spends twice its voltage in EU, 64 EU on LV, but only if it did some work.',
        'Подавай EU напряжения его тира, 1 А. Раз в 5 с он делает обход и тратит вдвое больше EU, чем его напряжение, 64 EU на LV, но только если что-то сделал.'), top(machine))
      say(scene, 120, tr('Higher voltage than its tier is simply refused: the manager stays empty, it does not explode.',
        'Напряжение выше его тира он просто не принимает: сборщик остаётся без энергии, но не взрывается.'), top(machine), PonderPalette.RED)
      scene.showControls(70, top(machine), PonderPointing.DOWN).withItem('minecraft:water_bucket')
      say(scene, 140, tr('Pipe in water: the tank holds 32 buckets per tier, from 32 on LV to 256 on UV. With tending on, it waters plants, adds fertilizer and sprays Weed-EX.',
        'Подведи воду: бак вмещает 32 ведра на тир, от 32 у LV до 256 у UV. С включённым уходом он поливает растения, вносит удобрение и распыляет Weed-EX.'), top(machine))
      say(scene, 120, tr('Tending is off by default. Turn it on in the machine screen; harvesting and full-growth-only are on.',
        'Уход по умолчанию выключен. Включи его в интерфейсе машины; сбор урожая и сбор только зрелых растений уже включены.'), top(machine))
      say(scene, 130, tr('The harvest goes into 14 output slots. Pull it out with an item pipe or conveyor: when all slots are full the manager stops.',
        'Урожай попадает в 14 выходных слотов. Забирай его предметной трубой или конвейером: когда все слоты заполнены, сборщик встаёт.'), top(machine), PonderPalette.RED)
    })
  })
}
