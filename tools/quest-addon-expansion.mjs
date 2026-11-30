export function expandAddonRoutes({ add, find, item, gt, fluid, chapters, quests, require, check }) {
  const foundry = 'hv_foundry', ev = 'ev_power', iv = 'iv_power', luv = 'luv_power', zpm = 'zpm_power', uv = 'uv_power'
  const operations = 'post_uv_operations', distribution = 'post_uv_distribution', finale = 'final_operation', me = 'me_network'
  const stage = (chapter, tier) => find(chapter, 'gtceu:' + tier + '_machine_hull')
  const catalyst = 'gtceu:gregsingularity_post_uv_supply_sync_record'
  const array = key => 'addons/' + key
  const pad = find(foundry, 'ad_astra:gregsingularity_launch_pad_tier_1')
  const fuelPreparation = find(foundry, 'ad_astra:gregsingularity_rocket_fueler')
  const landed = chapters.get(foundry).quests.find(q => q.tasks.some(t => t.type === 'dimension' && t.dimension === 'ad_astra:moon'))
  if (!landed) throw new Error('Moon landing quest is missing')
  require(landed.id, fuelPreparation)
  landed.description = ['Открой инвентарь ракеты и загрузи топливо в верхний слот. Возьми четыре детали ЭВА, заряженные баллоны и полные топливные капсулы для обратного рейса.']
  Object.assign(quests.get(fuelPreparation), {
    title: 'Топливная капсула Tier I',
    description: ['Заправь стальную жидкостную ячейку горючим Tier I. Пустые ячейки делаются в GregTech. Горючее можно налить в ячейку из производственного бака.'],
    tasks: [gt('steel_fluid_cell'), fluid('ad_astra:fuel', 1000)]
  })
  const supply = add(foundry, 'fuel-gt-pipe', 'Топливный слот ракеты',
    'Присядь и нажми ПКМ по ракете. Положи полную капсулу в верхний слот слева. Проверь уровень топлива и забери пустую капсулу в нижнем слоте.',
    [fuelPreparation, pad], [check()], [gt('stainless_steel_ring', 2)])
  add(foundry, 'fuel-flight-kit', 'Капсулы для обратного рейса',
    'Подготовь отдельные капсулы для вылета и возвращения. После посадки проверь запас топлива и пополни бак перед повторным стартом.',
    [supply], [gt('steel_fluid_cell', 2), fluid('ad_astra:fuel', 2000)], [gt('gold_single_cable', 2)])
  add(foundry, 'eva-kit', 'Комплект для первого выхода',
    'Собери четыре детали ЭВА и надень их во вкладке космической экипировки. Установи два заправленных баллона. Перед выходом проверь запас кислорода.',
    [fuelPreparation, find(foundry, 'ad_astra:gregsingularity_eva_chest')], [
      item('ad_astra:gregsingularity_eva_helmet'), item('ad_astra:gregsingularity_eva_chest'),
      item('ad_astra:gregsingularity_eva_leggings'), item('ad_astra:gregsingularity_eva_boots')
    ], [gt('steel_ring', 2)])

  const harvest = add(ev, 'ev-harvester', 'Привод сбора урожая EV',
    'Собери сборщик урожая EV из корпуса, насосов и схем. Закладывай отдельный отвод для урожая перед переходом к древесной ферме.',
    [stage(ev, 'ev')], [item('gtse:ev_harvester')], [gt('titanium_rotor')])
  add(ev, 'ev-tree-farm', 'Замкни цикл древесины',
    'Отправь сборщик урожая в сборщик EV вместе с мотором, насосом и титановыми плитами. На ферме выведи древесину и саженцы в отдельные ёмкости.',
    [harvest], [item('gtse:tree_farm')], [gt('double_titanium_plate')])
  const collector = add(ev, 'ev-nether-collector', 'Полевой коллектор Нижнего мира',
    'Собери коллектор из насоса EV, канталового кабеля и нержавейки. Перед запуском на месте проверь список рецептов и приготовь свободный накопитель.',
    [stage(ev, 'ev')], [item('gtse:ev_nether_collector')], [gt('kanthal_single_wire', 2)])
  add(ev, 'hv-mob-simulator', 'Стенд для добычи с мобов',
    'Собери симулятор на линии EV. Поставь ему отдельный выход предметов и проверь входные материалы по JEI, прежде чем заказывать партию.',
    [collector, stage(ev, 'ev')], [item('gtse:hv_mob_simulator')], [gt('titanium_plate', 2)])

  const mars = find(ev, 'ad_astra:gregsingularity_martian_pressure_liner')
  const venus = find(iv, 'ad_astra:gregsingularity_venus_thermal_screen')
  const glacio = find(luv, 'ad_astra:gregsingularity_glacio_reference_crystal')
  const europa = find(zpm, 'ad_astra:gregsingularity_zpm_europa_datum')
  const stationTiers = [
    [ev, 'ev', mars, 'Пробный дегидратор Марса', 'Используй марсианский вкладыш и химическую ванну EV. В одном баке держи промывочный раствор, в другом собирай обратку.'],
    [iv, 'iv', venus, 'Дегидратор с венерианским экраном', 'Поставь теплозащитный экран и детали IV на корпус предыдущего дегидратора. Горячую часть контура вынеси к стене цеха.'],
    [luv, 'luv', glacio, 'Дегидратор с опорой Гласио', 'Встрой опорный кристалл Гласио в дегидратор LuV. Подведи отдельный ввод и оставь место для ещё одной машины.'],
    [zpm, 'zpm', europa, 'Дегидратор по узлу Европы', 'Собери машину ZPM с узлом с Европы. Для будущего многоблока понадобятся четыре установки и отдельная линия припоя.']
  ]
  let dryer;
  for (const [chapter, tier, survey, title, guide] of stationTiers) {
    dryer = add(chapter, 'gtnn-dryer-' + tier, title, guide,
      [survey, stage(chapter, tier), dryer].filter(Boolean),
      [item('gtnn:' + tier + '_dehydrator')], [gt(tier + '_voltage_coil')])
  }
  require(array('dehydrator'), dryer)
  const hatch = add(operations, 'gtnn-catalyst-port', 'Два катализаторных люка',
    'Подготовь два люка катализатора. Сверь их расположение в структуре химического завода и оставь доступ для обслуживания.',
    [array('dehydrator')], [item('gtnn:catalyst_hatch', 2)], [gt('stainless_steel_plate', 2)])
  require(array('chemical-plant'), hatch)
  const feed = add(operations, 'gtnn-naquadah-feed', 'Реагенты для партии наквада',
    'Подготовь четыре обогащённые пыли наквада, 2400 мБ серной кислоты и 1600 мБ плавиковой. Протокол сверки поставок оставь в химическом заводе на следующие партии.',
    [array('chemical-plant')], [gt('enriched_naquadah_dust', 4), fluid('gtceu:sulfuric_acid', 2400), fluid('gtceu:hydrofluoric_acid', 1600)],
    [gt('naquadah_plate')])
  const leach = add(operations, 'gtnn-leach', 'Грязный наквадовый раствор',
    'Проведи вскрытие на химическом заводе и собери 1600 мБ раствора. Эту жидкость отправь в большой дегидратор.',
    [feed], [fluid('gtceu:impure_enriched_naquadah_solution', 1600)], [gt('fluorine_bucket')])
  require(array('naquadah-solution'), leach)
  const fuel = add(operations, 'gtnn-liquid-naquadah', 'Подготовка топлива к активации',
    'Смешай очищенный раствор и гелиевую плазму в химическом заводе. Добавь две пыли наквадрии и выведи топливо в отдельный бак.',
    [array('naquadah-solution')], [fluid('gtceu:naquadah_based_liquid_fuel', 1000)], [gt('naquadah_alloy_plate')])
  const sensor = add(ev, 'gtnn-neutron-sensor', 'Измерение нейтронного потока',
    'Изготовь датчик и оставь место для его замены снаружи установки. По датчику проверяй диапазон, прежде чем подавать топливо.',
    [stage(ev, 'ev')], [item('gtnn:neutron_sensor')], [gt('titanium_plate', 2)])
  const accelerator = add(distribution, 'gtnn-uv-accelerators', 'Пара ускорителей UV',
    'Собери два ускорителя на сборочной линии. Перед активацией выведи показания датчика и сверь требуемый диапазон в JEI.',
    [sensor, stage(uv, 'uv')], [item('gtnn:uv_neutron_accelerator', 2)], [gt('naquadah_alloy_plate')])
  require(array('neutron-activator'), accelerator)
  require(array('activated-naquadah'), fuel)
  const reactor = add(distribution, 'gtnn-uv-generator', 'Два реактора UV',
    'Собери два реакторных блока с протоколом поставок, датчиками нейтронов и урановыми пластинами. Они пойдут в большой реактор.',
    [sensor, stage(uv, 'uv'), find(operations, catalyst)], [item('gtnn:uv_naquadah_reactor', 2)], [gt('darmstadtium_plate', 2)])
  require(array('large-naquadah-reactor'), reactor)
  const components = add(operations, 'gtnn-component-line', 'Параллельная сборка компонентов',
    'Подготовь массив LuV и сборочную линию. Поставь отдельные шины для компонентов, которые повторяются в заказах на орбитальное оборудование.',
    [array('luv-array'), find(operations, catalyst)], [item('gtnn:component_assembly_line')], [gt('uv_emitter')])
  add(distribution, 'gtnn-circuit-line', 'Выделенная линия микросхем',
    'Используй линию компонентов и станок микросхем UV. Вынеси ускорители и схемы орбитальной линии на отдельные ячейки ME.',
    [components, find(distribution, 'gtceu:gregsingularity_distribution_load_fingerprint')],
    [item('gtnn:circuit_assembly_line')], [gt('darmstadtium_plate')])
  add(finale, 'gtnn-bedrock-extractor', 'Поздний добычной комплекс',
    'Возьми паровой бур как основу, добавь поршни UV и нейтроний. Перед запуском проверь требования установки к месту и заложи отдельный склад для потока руды.',
    [array('steam-miner'), array('large-naquadah-reactor')], [item('gtnn:homemade_bedrock_ore_machine')], [gt('neutronium_plate')])

  const binding = array('wireless-eu-binding')
  let hatchLink = add(zpm, 'gtt-wireless-send-zpm', 'Беспроводной передатчик ZPM',
    'Собери выходной люк с программой 4 и привяжи его к ключу питания. Запиши профиль рядом с шаблоном подачи припоя.',
    [binding], [item('gtmthings:zpm_2a_wireless_energy_output_hatch')], [gt('zpm_voltage_coil')])
  hatchLink = add(zpm, 'gtt-four-amp-zpm', 'Ввод ZPM на четыре ампера',
    'Для входного люка выбери программу 5. Подпиши ветвь по направлению потока и проверь потребление нескольких машин.',
    [hatchLink], [item('gtmthings:zpm_4a_wireless_energy_input_hatch')], [gt('naquadah_alloy_plate')])
  hatchLink = add(uv, 'gtt-sixteen-amp-uv', 'Шестнадцать ампер на шину UV',
    'Собери вход UV по программе 7. Перед включением всей линии проверь нагрузку на кабеле и настрой защиту.',
    [hatchLink, array('wireless-hatch')], [item('gtmthings:uv_16a_wireless_energy_input_hatch')], [gt('darmstadtium_plate')])
  add(distribution, 'gtt-laser-receive-uv', 'Приём лазерного потока на UV',
    'Отдельным шаблоном закажи лазерный приёмник на 256 А по программе 10. Для лазерной ветви нужен протокол сверки поставок.',
    [hatchLink, find(operations, catalyst)], [item('gtmthings:uv_256a_wireless_laser_target_hatch')], [gt('tungsten_steel_plate')])
  let cover = array('wireless-logistics')
  for (const [kind, title, guide] of [
    ['item', 'Удалённая раздача деталей', 'Улучши крышку передачи предметов и назначь фильтр на единственную деталь. Проверь, что сеть возвращает готовую партию в тот же склад.'],
    ['fluid', 'Удалённая подача технологической жидкости', 'Улучши жидкостную крышку. Выдели один вход для свежей жидкости и второй бак для обратки. Проверь обе линии одним циклом.']
  ]) cover = add(finale, 'gtt-advanced-' + kind, title, guide,
    [cover], [item('gtmthings:advanced_wireless_' + kind + '_transfer_cover')], [gt('naquadah_alloy_plate')])

  let accelerated = array('pattern-p2p')
  for (const [threads, chapter, tier, metal, text] of [
    [4, foundry, 'hv', 'stainless_steel', 'Запусти один сложный заказ и оставь свободными четыре параллельных операции.'],
    [16, ev, 'ev', 'titanium', 'Расширь CPU и проверь, что поставщики успевают принимать входы из очереди.'],
    [64, luv, 'luv', 'rhodium_plated_palladium', 'Подготовь сеть под несколько параллельных заказов и следи за буферами станков.'],
    [256, zpm, 'zpm', 'naquadah_alloy', 'Разгрузи очереди поздних станков и проверь, что партии жидкостей не делят выходной бак.']
  ]) accelerated = add(me, 'mae-accelerator-' + threads, 'Сопроцессор ME ×' + threads, text,
    [accelerated, stage(chapter, tier)], [item('mae2:' + threads + 'x_crafting_accelerator')], [gt(metal + '_plate')])
  for (const [kind, title, desc] of [
    ['item', 'Предметный P2P на несколько линий', 'Распредели руду по станкам и поставь независимый буфер на каждый выход.'],
    ['fluid', 'Жидкостный P2P с раздельной обраткой', 'Передай одну жидкость и выведи обратку в свой резервуар. Для второй жидкости используй отдельную пару туннелей.'],
    ['fe', 'FE для вспомогательного цеха', 'Разведи вспомогательные FE-потребители по сети ME. Проверь мощность отдельно от магистрали EU.'],
    ['redstone', 'Разрешение пуска по P2P', 'Свяжи вход с удалёнными концами. Проверь оба состояния сигнала при остановленном и работающем цехе.']
  ]) add(me, 'mae-multi-' + kind, title, desc, [array('pattern-p2p')],
    [item('mae2:' + kind + '_multi_p2p_tunnel')], [item('ae2:quartz_fiber', 2)])
  const expanded = add(me, 'ex-pattern-output', 'Поставщик для нескольких станков EV',
    'Установи увеличенный поставщик и оставь свободные буферы под предметы и жидкости. Закажи пробную партию и проверь возврат всех выходов.',
    [array('circuit-card'), stage(ev, 'ev')], [item('expatternprovider:ex_pattern_provider')], [item('ae2:blank_pattern', 2)])
  const iface = add(me, 'ex-interface', 'Расширенный буфер ME',
    'Собери расширенный интерфейс и настрой запас материала для смежного станка. Оставь отдельный путь для возврата готовой партии.',
    [expanded], [item('expatternprovider:ex_interface')], [item('ae2:calculation_processor')])
  add(me, 'ex-oversize', 'Интерфейс массовой подачи IV',
    'Используй расширенный интерфейс при сборке большого. Проверь, хватает ли места на первом входе, прежде чем давать две партии подряд.',
    [iface, stage(iv, 'iv')], [item('expatternprovider:oversize_interface')], [gt('tungsten_steel_plate')])
  add(me, 'mega-provider-station', 'Магистральный поставщик MEGA',
    'Собери поставщик с процессором накопления. Выдели ему отдельную ветвь с жидкостями и закодируй шаблон с возвратом двух выходов.',
    [expanded, array('accumulation-processor')], [item('megacells:mega_pattern_provider')], [item('ae2:blank_pattern', 4)])
  add(me, 'wireless-universal', 'Переносной терминал экспедиции',
    'Объедини переносные терминалы шаблонов и крафта. Сначала проверь связь внутри базы, затем подготовь её для орбитального склада.',
    [array('wireless-pattern'), stage(ev, 'ev')], [item('ae2wtlib:wireless_universal_terminal')], [item('ae2:quartz_fiber', 2)])
  add(me, 'wireless-loot-magnet', 'Магнит для работы у рудной линии',
    'Собери карту магнита и настрой терминал. Проверь сбор предметов возле дробилки, оставив перегруженный выход отключённым.',
    [expanded, stage(ev, 'ev')], [item('ae2wtlib:magnet_card')], [gt('titanium_plate')])
  add(me, 'wireless-remote-matrix', 'Испытание ME на орбитальном складе',
    'На удалённой базе проверь доступ через карту моста. Закажи небольшую партию с жидкостью и дождись возврата результата в сеть.',
    [array('quantum-card'), accelerated], [check()], [item('ae2:blank_pattern', 4)])
}
