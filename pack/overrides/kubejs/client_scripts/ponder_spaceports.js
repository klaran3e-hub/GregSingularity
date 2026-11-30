if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
    const pad = tier => 'ad_astra:gregsingularity_launch_pad_tier_' + tier
    const padState = tier => Block.id(pad(tier)).with('facing', 'south')
    const center = [2, 1, 2]
    const deck = [2.5, 1.5, 2.5]
    const pads = [2, 3, 4, 5, 6, 7].map(pad)
    const rockets = ['ad_astra:tier_2_rocket', 'ad_astra:tier_3_rocket', 'ad_astra:tier_4_rocket']

    function say(scene, ticks, text, at, color) {
      let caption = scene.text(ticks, text, at)
      if (color) caption = caption.colored(color)
      caption.placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 10)
    }

    // Spaceport.java LAYOUTS: tier, deck, footprint, tower height. Pad recipes: assembler seconds and EU/t.
    const layouts = [
      [2, 5, 9, 11, 92, 1920], [3, 5, 9, 13, 110, 7680], [4, 5, 11, 15, 128, 30720],
      [5, 7, 11, 16, 144, 30720], [6, 7, 13, 18, 180, 122880], [7, 7, 13, 20, 216, 507904]
    ]

    event.create(pads).scene('gs_spaceport_pads', tr('Launch pads Tier II to VII', 'Стартовые площадки от Tier II до Tier VII'), scene => {
      scene.scaleSceneView(0.4)
      scene.showBasePlate()
      scene.encapsulateBounds([2, 20, 2])
      scene.idle(10)
      say(scene, 110, tr('A launch pad is a single block. When placed, it unfolds its own deck, base, tower and supports.',
        'Стартовая площадка ставится одним блоком. При установке она сама разворачивает стол, основание, башню и опоры.'), deck)

      layouts.forEach(([tier, table, base, tower, seconds, eu], index) => {
        if (index > 0) {
          scene.world.hideSection(center, Facing.UP)
          scene.idle(15)
        }
        scene.world.setBlock(center, padState(tier), false)
        scene.world.showSection(center, Facing.DOWN)
        scene.idle(20)
        scene.showControls(60, deck, PonderPointing.DOWN).withItem(pad(tier))
        say(scene, 130, tr('Tier ' + roman[tier] + ': deck ' + table + ' × ' + table + ', base ' + base + ' × ' + base + ', tower ' + tower +
          ' blocks. It takes only the Tier ' + roman[tier] + ' rocket.',
          'Tier ' + roman[tier] + ': стол ' + table + ' × ' + table + ', основание ' + base + ' × ' + base + ', башня ' + tower +
          ' блоков. Принимает только ракету Tier ' + roman[tier] + '.'), deck)
        say(scene, 90, tr('Assembler: ' + seconds + ' s at ' + eu + ' EU/t.',
          'Сборщик: ' + seconds + ' с при ' + eu + ' EU/t.'), deck)
        if (tier === 4) say(scene, 100, tr('From Tier IV on, the pad has two towers: one behind the rocket and one in front.',
          'Начиная с Tier IV у площадки две башни: за ракетой и перед ней.'), deck)
      })

      say(scene, 120, tr('The pad needs no EU and no pipes. Fuel goes straight into the rocket.',
        'Площадке не нужны EU и трубы. Топливо заливается прямо в ракету.'), deck, PonderPalette.GREEN)
      say(scene, 140, tr('Placement fails if the base square or the tower height is blocked. Clear the area first.',
        'Площадка не встанет, если квадрат основания или высота башни заняты. Сначала расчисти место.'), deck, PonderPalette.RED)
      say(scene, 130, tr('At launch the towers tilt back by 38 degrees. Blocks behind them stop the countdown.',
        'При старте башни отклоняются назад на 38 градусов. Блоки за ними остановят отсчёт.'), deck, PonderPalette.RED)
      say(scene, 120, tr('A rocket of another tier is refused: each rocket needs a pad of exactly its tier.',
        'Ракету другого тира площадка не примет: каждой ракете нужна площадка ровно её тира.'), deck, PonderPalette.RED)
    })

    // NASA workbench and assembler recipes (zero_shift:space/nasa_tier_N_rocket, assembler/space/automate_tier_N_rocket),
    // fuel recipes in outer_space.js / orbital_foundry.js, planet tiers from the planets data.
    const ships = [
      [2, 'ev_assembler', 81, 1920, 1152,
        ['a Tier I rocket, a nose cone, a lunar vacuum seal, 4 desh plates, 4 fins, 2 desh tanks and a desh engine',
          'ракета Tier I, обтекатель, лунное вакуумное уплотнение, 4 деш-пластины, 4 стабилизатора, 2 деш-бака и деш-двигатель'],
        ['Fuel: Lunar Transfer Fuel. Chemical reactor, 33 s at 1920 EU/t: 1000 mB rocket fuel and 250 mB chilled vacuum coolant. The seal stays inside.',
          'Топливо: лунное перелётное. Химреактор, 33 с при 1920 EU/t: 1000 мБ ракетного топлива и 250 мБ охлаждённого вакуумного теплоносителя. Уплотнение остаётся внутри.'],
        ['Tier II opens Mars and Mercury.', 'Tier II открывает Марс и Меркурий.']],
      [3, 'iv_assembler', 93, 7680, 1728,
        ['a Tier II rocket, a nose cone, a Martian pressure liner, 4 ostrum plates, 4 fins, 2 ostrum tanks and an ostrum engine',
          'ракета Tier II, обтекатель, марсианский баровкладыш, 4 острумовые пластины, 4 стабилизатора, 2 острумовых бака и острумовый двигатель'],
        ['Fuel: cryo fuel. Chemical reactor, 30 s at 1920 EU/t: 1 ice shard, 1000 mB rocket fuel and 200 mB chilled vacuum coolant.',
          'Топливо: криотопливо. Химреактор, 30 с при 1920 EU/t: 1 осколок льда, 1000 мБ ракетного топлива и 200 мБ охлаждённого вакуумного теплоносителя.'],
        ['Tier III opens Venus. Cryo fuel burns 1000 mB per launch instead of 3000 mB.',
          'Tier III открывает Венеру. Криотоплива за старт уходит 1000 мБ вместо 3000 мБ.']],
      [4, 'luv_assembler', 105, 30720, 2304,
        ['a Tier III rocket, a nose cone, a Venusian heat shield, 4 calorite plates, 4 fins, 2 calorite tanks and a calorite engine',
          'ракета Tier III, обтекатель, венерианский теплозащитный экран, 4 калоритовые пластины, 4 стабилизатора, 2 калоритовых бака и калоритовый двигатель'],
        ['Fuel: Calorite Flight Gel. Chemical reactor, 46 s at 24576 EU/t: 1000 mB cryo fuel and 250 mB dielectric oil. The heat shield stays inside.',
          'Топливо: калоритовый лётный гель. Химреактор, 46 с при 24576 EU/t: 1000 мБ криотоплива и 250 мБ электроизоляционного масла. Экран остаётся внутри.'],
        ['Tier IV opens Glacio.', 'Tier IV открывает Гласио.']]
    ]

    event.create(rockets).scene('gs_spaceport_rockets', tr('Rockets Tier II to IV', 'Ракеты Tier II, III и IV'), scene => {
      scene.showBasePlate()
      scene.world.setBlock([1, 1, 2], 'ad_astra:nasa_workbench', false)
      scene.world.showSection([1, 1, 2], Facing.DOWN)
      scene.idle(15)
      const bench = [1.5, 1.8, 2.5], press = [3.5, 1.8, 2.5]
      ships.forEach(([tier, assembler, seconds, eu, solder, parts, fuel, route], index) => {
        const rocket = rockets[index]
        if (index > 0) {
          scene.world.hideSection([3, 1, 2], Facing.UP)
          scene.idle(12)
        }
        scene.world.setBlock([3, 1, 2], Block.id('gtceu:' + assembler).with('facing', 'south'), false)
        scene.world.showSection([3, 1, 2], Facing.DOWN)
        scene.idle(15)
        scene.showControls(60, bench, PonderPointing.DOWN).withItem(rocket)
        say(scene, 150, tr('Tier ' + roman[tier] + ' rocket on the NASA workbench: ' + parts[0] + '.',
          'Ракета Tier ' + roman[tier] + ' на верстаке NASA: ' + parts[1] + '.'), bench)
        say(scene, 130, tr('The same set in the assembler: ' + seconds + ' s at ' + eu + ' EU/t and ' + solder + ' mB solder. The NASA workbench stays in the machine.',
          'Тот же набор в сборщике: ' + seconds + ' с при ' + eu + ' EU/t и ' + solder + ' мБ припоя. Верстак NASA остаётся в станке.'), press)
        const item = scene.world.createItemEntity([3.5, 2.4, 2.5], [0, 0.03, 0], Item.of(rocket))
        say(scene, 150, tr(fuel[0], fuel[1]), press)
        scene.world.removeEntity(item)
        say(scene, 100, tr(route[0], route[1]), bench, PonderPalette.GREEN)
      })
      say(scene, 130, tr('Each tier consumes the previous rocket. The old pad will not launch it: build a pad of the new tier.',
        'Каждый тир собирается из предыдущей ракеты. Со старой площадки она не взлетит: построй площадку нового тира.'), bench, PonderPalette.RED)
      say(scene, 130, tr('A rocket item that still holds another fuel is refused by the pad. Drain the tank first.',
        'Ракету с другим топливом в баке площадка не примет. Сначала слей бак.'), press, PonderPalette.RED)
    })

    event.create(pads.concat(rockets)).scene('gs_spaceport_launch', tr('Fuel, launch and return', 'Заправка, старт и возвращение'), scene => {
      scene.scaleSceneView(0.5)
      scene.showBasePlate()
      scene.encapsulateBounds([2, 11, 2])
      scene.world.setBlock(center, padState(2), false)
      scene.world.showSection(center, Facing.DOWN)
      scene.idle(25)
      const bucket = global.gsItemId('lunar_transfer_fuel_bucket')

      scene.showControls(60, deck, PonderPointing.DOWN).rightClick().withItem('ad_astra:tier_2_rocket')
      say(scene, 110, tr('Click the deck with the rocket. It stands in the middle of the pad.',
        'Нажми ракетой по настилу. Она встанет в центр площадки.'), deck)
      scene.showControls(60, deck, PonderPointing.DOWN).withItem('gtceu:lv_canner')
      say(scene, 130, tr('Fill fuel into buckets in a canner: 1000 mB per bucket, 4 s at 24 EU/t.',
        'Разлей топливо по вёдрам в консервирующем механизме: 1000 мБ на ведро, 4 с при 24 EU/t.'), deck)
      scene.showControls(60, deck, PonderPointing.DOWN).rightClick().whileSneaking().withItem(bucket)
      say(scene, 140, tr('Sneak-click the rocket and put the buckets into its fuel slot. A pipe cannot fill a rocket.',
        'Нажми по ракете с Shift и положи вёдра в слот топлива. Трубой ракету не заправить.'), deck)
      say(scene, 130, tr('On pads V to VII, sneak-click the deck with an empty hand to open the rocket.',
        'На площадках V, VI и VII открой ракету: нажми по настилу с Shift пустой рукой.'), deck)
      say(scene, 140, tr('One launch burns 3000 mB. Only cryo fuel burns 1000 mB.',
        'Один старт сжигает 3000 мБ. Только криотоплива уходит 1000 мБ.'), deck)
      say(scene, 150, tr('An empty tank or the wrong fuel keeps the rocket on the ground. Each tier takes only its own fuel.',
        'С пустым баком или чужим топливом ракета не взлетит. Каждый тир принимает только своё топливо.'), deck, PonderPalette.RED)

      say(scene, 140, tr('Board in a full space suit with filled oxygen cylinders. The tower swings in and the clamps lock in 68 ticks.',
        'Садись в полном скафандре с заправленными баллонами. Башня подойдёт, и зажимы закроются за 68 тиков.'), deck)
      say(scene, 120, tr('Hold Space to start the countdown. The clamps open and the towers tilt away.',
        'Удерживай пробел, чтобы начать отсчёт. Зажимы раскроются, башни отклонятся.'), deck)
      say(scene, 140, tr('The countdown stops if anything is above the rocket. The fuel is returned. Keep the sky clear.',
        'Отсчёт прервётся, если над ракетой что-то есть. Топливо вернётся в бак. Держи небо над площадкой свободным.'), deck, PonderPalette.RED)

      say(scene, 130, tr('The rocket remembers this pad. On descent hold Space to brake.',
        'Ракета запоминает эту площадку. При спуске удерживай пробел для торможения.'), deck)
      scene.showControls(60, deck, PonderPointing.DOWN).withItem(pad(2))
      say(scene, 150, tr('To fly back you need a pad of the same tier at the landing site and 3000 mB more fuel.',
        'Для обратного рейса нужна площадка того же тира на месте посадки и ещё 3000 мБ топлива.'), deck)
      say(scene, 150, tr('No spare pad or return fuel means no way home. Pack both before you launch.',
        'Без запасной площадки и топлива на обратный путь домой не вернуться. Возьми их до старта.'), deck, PonderPalette.RED)
      say(scene, 150, tr('Pads V to VII: a docked rocket opens 8 cargo slots from below the pad block. A hopper or pipe under it loads cargo.',
        'Площадки V, VI и VII: у закреплённой ракеты 8 грузовых слотов доступны снизу блока площадки. Воронка или труба под ним грузит трюм.'), deck)
    })
  })
}
