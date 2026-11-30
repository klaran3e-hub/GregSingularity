export function expandOperationsHandbook({ add, find, item, gt, fluid, chapters, check }) {
  const code = key => 'addons/' + key;
  const hv = 'hv_foundry', ev = 'ev_power', iv = 'iv_power', luv = 'luv_power', zpm = 'zpm_power', uv = 'uv_power';
  const after = 'post_uv_operations', dispatch = 'post_uv_distribution', me = 'me_network', storage = 'drawers';
  const stage = (chapter, tier) => find(chapter, 'gtceu:' + tier + '_machine_hull');
  const sector = name => ({type: 'dimension', dimension: name});
  const spaceItem = name => 'ad_astra:gregsingularity_' + name;
  const visit = (chapter, dimension) => {
    const quest = chapters.get(chapter).quests.find(q => q.tasks.some(t => t.type === 'dimension' && t.dimension === dimension));
    if (!quest) throw new Error('Missing expedition to ' + dimension);
    return quest.id;
  };
  function chain(chapter, group, parent, rows) {
    let previous = parent;
    for (const [key, title, description, tasks, requirements = []] of rows) {
      previous = add(chapter, group + '-' + key, title, description, [previous, ...requirements], tasks);
    }
    return previous;
  }

  const steamInput = chain('steam', 'steam-supply', find('steam', 'gtceu:lp_steam_solid_boiler'), [
    ['water', 'Вода у котельной', 'Поставь два деревянных барабана и оставь доступ к ним со стороны, где будешь заливать воду. Собери короткий контур до котла.',
      [gt('wood_drum', 2), gt('bronze_normal_fluid_pipe', 4)]],
    ['buffer', 'Запас перед первым пуском', 'Подготовь бронзовый барабан перед первым пуском. Подключи его к отводу от котла.', [gt('bronze_drum')]],
    ['fuel', 'Смена у котла', 'Приготовь партию древесного угля для котла. Перед розжигом залей воду и проверь, что бак не пуст.', [item('minecraft:charcoal', 32)]],
    ['return', 'Проверь выхлоп', 'Освободи выхлопную сторону паровой машины. Поставь отдельно приёмный сундук, чтобы он не перекрыл выброс.', [check()]]
  ]);
  chain('steam', 'steam-parallel', code('steam-separator'), [
    ['volume', 'Пара на две машины', 'Поставь трубы большего сечения на общей линии, а тонкие оставь для ответвлений. Проверь работу литейной и сепаратора одновременно.',
      [gt('bronze_large_fluid_pipe', 6)], [steamInput]],
    ['sort', 'Выходы сепаратора', 'Отведи основной продукт в первый ящик, а побочные материалы во второй. Проверь, что переполнение первого ящика видно до набора следующей партии.',
      [item('storagedrawers:oak_full_drawers_2')]]
  ]);
  chain('lv', 'lv-steam', code('steam-washer'), [
    ['washing', 'Замкни водяную разводку промывки', 'Разведи воду к паровой промывочной и к котлу. При отключении промывки у котла должен оставаться отдельный резерв.',
      [gt('lv_super_tank'), gt('bronze_drum')]],
    ['sludge', 'Промытая проба', 'Промой железное сырьё и отложи четыре промытые руды для следующей операции.', [gt('purified_iron_ore', 4)]],
    ['blend', 'Большая партия шихты', 'Подай пыли меди и олова в паровой смеситель и собери бронзовую пыль на отдельном выходе.',
      [gt('bronze_dust', 8)], [code('steam-mixer')]]
  ]);
  chain(hv, 'hv-steam', code('steam-centrifuge'), [
    ['bridge', 'Пар для тяжёлых роторов', 'Установи распределитель пара между центрифугой и паровой турбиной. Оставь каждый агрегат на своей ветке.',
      [gt('stainless_steel_large_fluid_pipe', 6), gt('stainless_steel_drum')]],
    ['sample', 'Пробный цикл центрифуги', 'Выбери в JEI операцию с побочным продуктом. Проверь заполнение обоих выходов перед тем, как забрать готовую партию.',
      [check()]]
  ]);

  const harvesters = [
    ['lv', 'lv', 'LV', 'Начни с одного участка. Поставь сундук у предметного выхода и проверь, какие семена остаются после сбора.'],
    ['mv', 'mv', 'MV', 'Раздели семена и плоды. Оставь в сети запас семян на случай остановки фермы.'],
    [hv, 'hv', 'HV', 'Вынеси ферму в отдельную ветку. Сверь потребление с кабелем и протестируй работу, пока центральное хранилище заполнено.']
  ];
  let previous;
  for (const [chapter, tier, name, description] of harvesters) {
    previous = add(chapter, 'crop-harvest-' + tier, 'Сбор урожая ' + name, description,
      [stage(chapter, tier), previous].filter(Boolean), [item('gtse:' + tier + '_harvester')]);
  }
  const farmEV = add(ev, 'gtse-seed-reserve', 'Древесный резерв участка',
    'Собери восемь саженцев той же породы, которую перерабатывает древесная ферма. Выведи саженцы отдельно от брёвен.',
    [code('ev-tree-farm'), previous], [item('minecraft:oak_sapling', 8)]);
  chain(iv, 'gtse-iv-farm', stage(iv, 'iv'), [
    ['harvest', 'Сборщик урожая IV', 'Подключи сборщик к своим бакам и складу. Чтобы побочные продукты не останавливали установку, проверь фильтры на обоих выходах.',
      [item('gtse:iv_harvester')], [farmEV]],
    ['mob', 'Симулятор IV', 'Вынеси симулятор на отдельный заказ AE2. Настрой выход всех продуктов рецепта и проверь, хватает ли входного материала на несколько циклов.',
      [item('gtse:iv_mob_simulator')], [code('hv-mob-simulator')]],
    ['nether', 'Коллектор IV', 'Перед выездом собери коллектор и замени линию выдачи. Её объём должен вмещать целую партию из JEI.',
      [item('gtse:iv_nether_collector')], [code('ev-nether-collector')]]
  ]);
  add(ev, 'gtse-ev-simulator-production', 'Камера симуляции EV',
    'Подними симулятор на EV. Проверь партии сначала с пустым и затем с частично заполненным выходным сундуком.',
    [code('hv-mob-simulator'), stage(ev, 'ev')], [item('gtse:ev_mob_simulator')]);

  const expedition = [
    [hv, 'hv', 'ad_astra:moon', 'Луна', 'Полевая подача кислорода', 'oxygen_cylinder', 3000],
    [ev, 'ev', 'ad_astra:mars', 'Марс', 'Титановые баллоны', 'reinforced_oxygen_cylinder', 6000],
    [iv, 'iv', 'ad_astra:venus', 'Венера', 'Баллоны Tier III', 'oxygen_cylinder_tier_3', 9000],
    [luv, 'luv', 'ad_astra:glacio', 'Гласио', 'Баллоны Tier IV', 'oxygen_cylinder_tier_4', 12000],
    [zpm, 'zpm', 'zero_shift:europa', 'Европа', 'Баллоны Tier V', 'oxygen_cylinder_tier_5', 16000],
    [uv, 'uv', 'zero_shift:titan', 'Титан', 'Баллоны Tier VI', 'oxygen_cylinder_tier_6', 24000]
  ];
  let tank;
  for (const [chapter, tier, world, destination, title, cylinder, amount] of expedition) {
    const stock = add(chapter, 'expedition-cylinder-' + tier, title,
      'Собери два баллона на этом тире. Один возьми основным, второй оставь в запасе. Перед вылетом заправь их через консервирующую машину.',
      [stage(chapter, tier), tank || code('eva-kit')], [item(spaceItem(cylinder), 2)]);
    tank = add(chapter, 'expedition-oxygen-' + tier, 'Запас кислорода · ' + destination,
      'Проверь источник кислорода и заготовь ' + amount + ' мБ для одного баллона. Для обратного рейса приготовь ещё одну заправку.',
      [stock], [fluid('gtceu:oxygen', amount)]);
    const cryogenic = tier === 'iv';
    const supply = cryogenic ? 'Криотопливо для Tier III заливай в ячейки из нержавейки.' :
      'Возьми полные капсулы с горючим своего тира.';
    const survey = add(chapter, 'expedition-field-' + tier, 'Полевой цикл · ' + destination,
      supply + ' Возьми запасной баллон и проверь остаток кислорода перед выходом на поверхность.',
      [visit(chapter, world), tank], [sector(world), gt(cryogenic ? 'stainless_steel_fluid_cell' : 'steel_fluid_cell', 2)]);
    add(chapter, 'expedition-recovery-' + tier, 'Заправка для обратного рейса · ' + destination,
      'Загрузи полные капсулы в топливный слот и забери пустые. Проверь уровень в ракете и оставь на базе запас для следующего прилёта.',
      [survey], [check()]);
  }
  const landing = find(hv, 'ad_astra:gregsingularity_launch_pad_tier_1');
  chain(hv, 'flight-logistics', landing, [
    ['kit', 'Запасной стартовый стол', 'Собери два стартовых стола одного тира. Оставь один на домашней базе, второй припаси для посадки и повторного старта.',
      [item('ad_astra:gregsingularity_launch_pad_tier_1', 2)]],
    ['dock', 'Запас сменных капсул', 'Оставь запас топлива на каждой площадке. После заправки держи пустые ячейки отдельно от полных.',
      [gt('steel_fluid_cell', 4)], [code('fuel-gt-pipe')]]
  ]);
  add(after, 'expedition-cylinder-post-uv', 'Нейтрониевые баллоны Tier VII',
    'Собери пару баллонов и выдай одну заправку в 32 000 мБ чистого кислорода. Проверь, что хранилище консервирующей машины вмещает всю порцию.',
    [tank], [item('ad_astra:gregsingularity_oxygen_cylinder_tier_7', 2), fluid('gtceu:oxygen', 32000)]);

  const environment = [
    [ev, 'heat', 'Марсианская защита', 'Собери четыре детали теплозащитного комплекта. Проверь на Меркурии, уходит ли кислород из баллонов на выходе с базы.', 'ad_astra:mercury', 'chestplate'],
    [ev, 'refractory', 'Жаростойкая оболочка', 'Замени базовые детали на усиленные с остриумом. Проверь, что после переоснащения в космической вкладке остались оба баллона.', 'ad_astra:mars', 'chestplate'],
    [luv, 'cryo', 'Криозащита наружных работ', 'Изолируй четыре детали криоскафандра. Убери старый заряд из баллонов перед сменой комплекта и оставь резерв на Гласио.', 'ad_astra:glacio', 'chestplate'],
    [zpm, 'pressure', 'Выход на поверхность Европы', 'Возьми полный гермокомплект и два баллона. Проверь защиту на поверхности и оставь запас кислорода у шлюза.', 'zero_shift:europa', 'chestplate']
  ];
  for (const [chapter, family, title, guide, world, body] of environment) {
    const hit = add(chapter, 'expedition-suit-' + family, title, guide,
      [visit(chapter, world), code('eva-kit')], ['helmet', body, 'leggings', 'boots'].map(part => item(spaceItem(family + '_' + part))));
    add(chapter, 'expedition-suit-check-' + family, 'Проверка комплекта · ' + title,
      'Проверь четыре слота космической вкладки на поверхности. После выхода вернись к запасному баллону и сравни остаток кислорода.',
      [hit], [sector(world)]);
  }

  const engines = [
    [ev, 'ev', 'ad_astra:gregsingularity_martian_pressure_liner', 'Питание марсианской базы', 'gtceu:rp_1_mixed_fuel'],
    [iv, 'iv', 'ad_astra:gregsingularity_venus_thermal_screen', 'Генерация за тепловым экраном', 'gtceu:dense_hydrazine_mixed_fuel'],
    [luv, 'luv', 'ad_astra:gregsingularity_glacio_reference_crystal', 'Резерв для базы на Гласио', 'gtceu:udmh_rocket_fuel']
  ];
  let propulsion;
  for (const [chapter, tier, source, title, fuel] of engines) {
    propulsion = add(chapter, 'gtnn-orbital-generator-' + tier, title,
      'Собери стационарный ракетный двигатель GT-- для отдельной линии EU. Подведи топливо через резервуар и проверь рецепт выработки в JEI.',
      [find(chapter, source), stage(chapter, tier), propulsion].filter(Boolean), [item('gtnn:' + tier + '_rocket_engine')]);
    add(chapter, 'gtnn-orbital-fuel-' + tier, 'Топливный запас ' + tier.toUpperCase(),
      'Свари пробную партию топлива для стационарной установки. Оставь его в отдельном барабане от горючего для ракеты.',
      [propulsion], [fluid(fuel, 1000)]);
  }
  chain(after, 'gtnn-chemical-supply', code('chemical-plant'), [
    ['cages', 'Облицовка химического завода', 'Подготовь корпуса и убери трубы, которые перекрывают доступ к катализаторным люкам.',
      [item('gtnn:process_machine_casing', 8)]],
    ['acid-tank', 'Два кислотных буфера', 'Разнеси серную и плавиковую кислоты по разным ёмкостям на заводе. Соединение с возвратом раствора должно оставаться изолированным.',
      [gt('zpm_quantum_tank', 2), fluid('gtceu:sulfuric_acid', 2400), fluid('gtceu:hydrofluoric_acid', 1600)]],
    ['fluid-line', 'Линия до дегидратора', 'Проложи устойчивую к реагенту трубу от химического завода до дегидратора. Проверь, что шаблон не отправляет раствор второй раз до полного возврата.',
      [item('gtnn:polybenzimidazole_pipe', 8)], [code('gtnn-leach')]]
  ]);
  chain(dispatch, 'gtnn-activation-shift', code('neutron-activator'), [
    ['sensors', 'Две независимые точки измерения', 'Закрепи датчик на установке. Второй оставь для сравнения показаний перед подачей активируемой партии.',
      [item('gtnn:neutron_sensor', 2)]],
    ['clean', 'Буфер очищенного раствора', 'Дождись полной партии и сверяй количество на выходе большого дегидратора. Отметь точку отбора для химического завода.',
      [fluid('gtceu:enriched_naquadah_solution', 2000)], [code('naquadah-solution')]],
    ['batch', 'Резерв активированного топлива', 'Отправь активированную партию в отдельный бак. Запланируй сбор отработанного топлива до запуска большого реактора.',
      [fluid('gtceu:naquadah_based_liquid_fuel_excited', 2000)], [code('activated-naquadah')]],
    ['power', 'Введи реактор в нагрузку', 'Подключи отдельную силовую ветку и поэтапно добавь потребителей. Проверь возврат отработанного топлива.',
      [fluid('gtceu:naquadah_based_liquid_fuel_depleted', 2000)], [code('large-naquadah-reactor')]]
  ]);
  add(dispatch, 'gtnn-assembly-coldstart', 'Сухой прогон сборочной линии',
    'Изолируй секции компонентов и схем. Запусти пробный заказ на одном наборе входов и проверь, что результат возвращается в ME.',
    [code('gtnn-component-line'), code('gtnn-circuit-line')], [check()]);

  const iron = find(storage, 'storagedrawers:controller');
  const cases = [
    ['copper', 'Медный сундук', 'Поставь его возле дробилки: предметы, которые ещё не накопились для ящиков, можно собирать здесь.'],
    ['iron', 'Железный сундук', 'Оставь вокруг сундука место для предметной трубы. Проверь блокировку доступа люком, если он стоит под потолком.'],
    ['gold', 'Золотой склад', 'Выдели место под очередь входных материалов и подпиши сундук, чтобы его не перепутать с резервом.'],
    ['diamond', 'Алмазное хранилище', 'Проверь вместимость при полной партии. Разведи входы и выходы, чтобы предметы не проходили по кругу.']
  ];
  let last = iron;
  for (const [material, name, description] of cases) last = add(storage, 'chest-' + material, name, description, [last], [item('ironchest:' + material + '_chest')]);
  chain(storage, 'chest-upgrades', last, [
    ['crystal', 'Прозрачный модуль', 'Улучши алмазный сундук до кристального на месте и проверь, что содержимое и подключённая труба сохранились.',
      [item('ironchest:crystal_chest')]],
    ['obsidian', 'Защищённый аварийный запас', 'Собери обсидиановый сундук и поставь у аварийного выключателя. Оставь внутри запас проводки и инструмент обслуживания.',
      [item('ironchest:obsidian_chest')]]
  ]);
  for (const [before, afterMaterial, anchor] of [['wood','copper','copper'],['copper','iron','iron'],['iron','gold','gold'],['gold','diamond','diamond']]) {
    add(storage, 'chest-upgrade-' + anchor, 'Переоснащение сундука · ' + anchor.toUpperCase(),
      'Сделай адаптер и используй его на установленном сундуке. Перед заменой отметь, сколько слотов было занято, и проверь склад после улучшения.',
      [code('chest-' + anchor)], [item('ironchest:' + before + '_to_' + afterMaterial + '_chest_upgrade')]);
  }
  const backpackRoutes = [
    ['pickup', 'Сбор на шахте', 'Добавь модуль подбора. Проверь, что выпавшее сырьё попадает в рюкзак, пока в нём есть место.'],
    ['filter', 'Рюкзак под одну партию', 'Настрой фильтр для выбранной группы ресурсов и проверь его на двух разных предметах.'],
    ['compacting', 'Уплотнение добычи', 'Включи уплотнение для одного вида материала. Проверь, что результат совпадает с выбранным рецептом.'],
    ['deposit', 'Разгрузка у склада', 'Выбери фильтр разгрузки и примени рюкзак на входном сундуке, прежде чем отдавать всю партию.'],
    ['refill', 'Запас стройматериалов', 'Задай слот пополнения. Потрать часть стака стройблоков и проверь выдачу из рюкзака.'],
    ['tool_swapper', 'Смена рабочего инструмента', 'Настрой замену, сделай пробный цикл у рудной жилы и оставь рукоятки и запасной инструмент в отдельных слотах.'],
    ['tank', 'Переносной резервуар', 'Поставь бак в рюкзак. Переливай один тип жидкости и проверяй остаток до выезда.'],
    ['pump', 'Перелив у оборудования', 'Добавь насос в рюкзак с резервуаром. Выбери направление перекачки и протестируй его на пустом барабане.'],
    ['restock', 'Пополнение ячеек', 'Настрой набор деталей для полевого ремонта. Проверь, что лишние предметы остаются в станционном сундуке.'],
    ['magnet', 'Магнит для рудной выработки', 'Ограничь магнит фильтром, чтобы инструменты и лишние камни не заполняли экспедиционный рюкзак.'],
    ['advanced_filter', 'Тонкая настройка фильтра', 'Сверь расширенный фильтр на нескольких похожих рудных продуктах. Оставь в приоритете материал текущего заказа.'],
    ['advanced_pump', 'Расширенная перекачка', 'Улучши насос и проверь работу с переносным баком на том же маршруте.']
  ];
  const bagTargets = new Map();
  for (const [name, title, description] of backpackRoutes) {
    const origin = name.startsWith('advanced_') ? bagTargets.get(name.slice(9)) :
      name === 'pump' ? bagTargets.get('tank') : code(name === 'tank' || name === 'magnet' ? 'gold_backpack' : 'iron_backpack');
    bagTargets.set(name, add(storage, 'backpack-module-' + name, title, description, [origin],
      [item('sophisticatedbackpacks:' + name + '_upgrade')]));
  }
  let bags = code('gold_backpack');
  for (const tier of ['starter_tier', 'tier_1', 'tier_2', 'tier_3', 'tier_4']) {
    bags = add(storage, 'backpack-stacks-' + tier, 'Увеличенные стаки · ' + tier.replace('starter_tier', 'Старт').replace('tier_', 'Tier '),
      'Вставь модуль в рюкзак и проверь вместимость на обычной партии руды. Перед заменой убери лишние стаки из ячеек.',
      [bags], [item('sophisticatedbackpacks:stack_upgrade_' + tier)]);
  }

  const p2p = code('pattern-p2p');
  chain(me, 'ae2-p2p', p2p, [
    ['both', 'Два адреса для шаблонов', 'Привяжи два выхода к одному входу Pattern P2P. Запусти одинаковый рецепт на двух станках и проверь возврат из каждого.',
      [item('mae2:pattern_multi_p2p_tunnel')], [stage(ev, 'ev')]],
    ['memory', 'Резерв ключей сети', 'Запасные карты держи у вводного кабеля. Перенеси настройки пары туннелей после демонтажа одного из них.',
      [item('ae2:memory_card', 2)]],
    ['power', 'Магистраль EU по P2P', 'Подключи источник с одной стороны, сначала дай нагрузку на один приёмник и измерь предел сети.',
      [item('mae2:eu_multi_p2p_tunnel')], [stage(iv, 'iv')]]
  ]);
  chain(me, 'ae2-provider-controls', code('ex-interface'), [
    ['bus', 'Интерфейс скрытой установки', 'Установи плоский интерфейс на стену цеха. Проверь выдачу предмета и жидкости через его соседний блок.',
      [item('expatternprovider:ex_interface_part')]],
    ['cover', 'Тонкий поставщик шаблонов', 'Используй плоский вариант для станка, где к выходу нужен свободный проход. Проверь передачу одного шаблона.',
      [item('expatternprovider:ex_pattern_provider_part')]],
    ['oversize-part', 'Массовый интерфейс на стене', 'Собери плоский увеличенный интерфейс. Проверь фактическое число мест в буфере при одновременной работе.',
      [item('expatternprovider:oversize_interface_part')], [code('ex-oversize')]]
  ]);
  chain(me, 'mega-processor', code('accumulation-processor'), [
    ['press', 'Сменный пресс накопителя', 'Сохрани второй пресс рядом с линией печати. Установи его в резервный станок перед серией заказов.',
      [item('megacells:accumulation_processor_press', 2)]],
    ['plate', 'Печатные заготовки для накопителей', 'Подготовь четыре печатных процессора. Оставь одну заготовку в резерве для проверки шаблона.',
      [item('megacells:printed_accumulation_processor', 4)]],
    ['case', 'Корпуса ячеек двух контуров', 'Собери отдельные корпуса для предметной и жидкостной ячейки, чтобы их не перепутать при автоматизации.',
      [item('megacells:mega_item_cell_housing'), item('megacells:mega_fluid_cell_housing')]]
  ]);
  const mega = [
    ['1m', '1M', zpm, 'zpm'], ['4m', '4M', zpm, 'zpm'], ['16m', '16M', uv, 'uv'],
    ['64m', '64M', uv, 'uv'], ['256m', '256M', uv, 'uv']
  ];
  let cells = code('accumulation-processor');
  for (const [size, title, chapter, tier] of mega) {
    const base = add(me, 'mega-items-' + size, 'Предметный накопитель ' + title,
      'Подключи ячейку для предметов. Перед серийной загрузкой проверь число типов и свободную ёмкость.',
      [cells, stage(chapter, tier)], [item('megacells:item_storage_cell_' + size)]);
    cells = add(me, 'mega-fluids-' + size, 'Жидкостный накопитель ' + title,
      'Отдельной ячейкой прими техническую жидкость. Проверь свободное место перед запуском двух партий.',
      [base], [item('megacells:fluid_storage_cell_' + size)]);
    add(me, 'mega-cpu-' + size, 'Память автосборки ' + title,
      'Встрой память в CPU. Проверь показатель свободных байтов заказом, который превышал ёмкость предыдущего блока.',
      [base], [item('megacells:' + size + '_crafting_storage')]);
  }
  chain(me, 'mega-bus', code('mega-provider-station'), [
    ['interface', 'Интерфейс массовой подачи MEGA', 'Собери интерфейс и отведи один резервуар на обмен с химическим производством.',
      [item('megacells:mega_interface')]],
    ['thin-interface', 'Интерфейс MEGA на кабеле', 'Установи кабельную версию на узком участке. Сверь каналы и проверь доступ к обоим выходам.',
      [item('megacells:cable_mega_interface')]],
    ['thin-provider', 'Поставщик MEGA на кабеле', 'Проверь, что шаблоны передаются на соседнюю машину после перестановки интерфейса.',
      [item('megacells:cable_mega_pattern_provider')]],
    ['energy', 'Резерв энергии в MEGA', 'Поставь энергоячейку и проверь, сколько продержится склад при снятии основного питания.',
      [item('megacells:mega_energy_cell')]]
  ]);
  chain(me, 'mega-service', cells, [
    ['dock', 'Док для обмена с ячейками', 'Поставь док у склада. Подключи переносную ячейку и проверь импорт и выгрузку на пробной единице.',
      [item('megacells:cell_dock')]],
    ['liquid', 'Переносной жидкостный резерв ME', 'Возьми заряженную переносную ячейку на дальний объект и сверяй количество до подключения к чужому контуру.',
      [item('megacells:portable_fluid_cell_16m')]],
    ['bulk', 'Ячейка одного материала', 'Выбери сжатый сырьевой запас для одного потока. Проверь поведение при добавлении предмета другого вида.',
      [item('megacells:bulk_item_cell')]],
    ['unpack', 'Декомпрессия потока', 'Кодируй шаблон выпуска из сжатого запаса, проверь ровную выдачу по запросу и отдельно отводи побочные продукты.',
      [item('megacells:decompression_module'), item('megacells:decompression_pattern')]]
  ]);
  chain(me, 'wireless-workbench', code('wireless-universal'), [
    ['import', 'Удалённый приём ресурсов', 'Проверь карту импорта на одного вида сырья. Оставь выключенную карту в резерве, пока не настроен фильтр.',
      [item('ae2insertexportcard:insert_card')]],
    ['export', 'Удалённая выдача ремкомплекта', 'Запроси из сети только крепления и провода. Рабочие инструменты оставь вне фильтра.',
      [item('ae2insertexportcard:export_card')]],
    ['charging', 'Запасная ячейка у рабочих мест', 'Подготовь внешнюю энергоячейку для сети. Проверь, что переносные терминалы и поставщики доступны в пределах базы.',
      [item('ae2:dense_energy_cell', 2)]]
  ]);
}
