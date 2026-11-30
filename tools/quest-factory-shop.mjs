export const factoryToken = 'gtceu:gregsingularity_factory_token';

const shelves = [
  ['start', 'Начало', 'minecraft:crafting_table', 'minecraft:stick', 96, 3, [
    ['Хлеб', 'minecraft:bread', 4, 4], ['Верёвка', 'minecraft:string', 8, 6],
    ['Факелы', 'minecraft:torch', 16, 6], ['Кожаный запас', 'minecraft:leather', 4, 9],
    ['Стеклянные бутылки', 'minecraft:glass_bottle', 6, 7]
  ]],
  ['steam', 'Паровой век', 'gtceu:lp_steam_solid_boiler', 'minecraft:charcoal', 48, 5, [
    ['Бронзовые трубы', 'gtceu:bronze_normal_fluid_pipe', 8, 9],
    ['Бронзовые кольца', 'gtceu:bronze_ring', 12, 10],
    ['Бронзовые пластины', 'gtceu:bronze_plate', 6, 12],
    ['Крепёж для первых корпусов', 'gtceu:bronze_screw', 12, 9],
    ['Медная фольга для проводки', 'gtceu:copper_foil', 10, 12]
  ]],
  ['lv', 'LV', 'gtceu:lv_machine_hull', 'gtceu:tin_single_wire', 64, 7, [
    ['Оловянный кабель', 'gtceu:tin_single_cable', 12, 14], ['Стальные крепления', 'gtceu:steel_bolt', 16, 14],
    ['Уплотнения для насосов', 'gtceu:rubber_ring', 12, 15], ['Стальные трубы', 'gtceu:steel_normal_fluid_pipe', 8, 18],
    ['Стальные стержни', 'gtceu:steel_rod', 10, 19]
  ]],
  ['mv', 'MV', 'gtceu:mv_machine_hull', 'gtceu:polyethylene_foil', 64, 9, [
    ['Медный кабель', 'gtceu:copper_single_cable', 16, 19], ['Алюминиевый крепёж', 'gtceu:aluminium_screw', 16, 20],
    ['Листы полиэтилена', 'gtceu:polyethylene_plate', 8, 22], ['Алюминиевые рамы', 'gtceu:aluminium_frame', 6, 25],
    ['Чистый кварц для сети', 'ae2:quartz_fiber', 12, 24]
  ]],
  ['hv_foundry', 'HV', 'gtceu:hv_machine_hull', 'gtceu:stainless_steel_foil', 64, 12, [
    ['Трубопровод из нержавейки', 'gtceu:stainless_steel_normal_fluid_pipe', 10, 24],
    ['Болты из нержавейки', 'gtceu:stainless_steel_bolt', 16, 22],
    ['Нержавеющие листы', 'gtceu:stainless_steel_plate', 8, 32],
    ['Золотой кабель', 'gtceu:gold_single_cable', 16, 27],
    ['Канталовая проволока', 'gtceu:kanthal_single_wire', 10, 33]
  ]],
  ['ev_power', 'EV', 'gtceu:ev_machine_hull', 'gtceu:titanium_rod', 64, 15, [
    ['Титановые кольца', 'gtceu:titanium_ring', 12, 30], ['Титановые болты', 'gtceu:titanium_bolt', 16, 31],
    ['Титановые трубопроводы', 'gtceu:titanium_normal_fluid_pipe', 10, 36],
    ['Листы титана', 'gtceu:titanium_plate', 8, 41],
    ['Литая проводка EV', 'gtceu:aluminium_single_cable', 16, 35]
  ]],
  ['iv_power', 'IV', 'gtceu:iv_machine_hull', 'gtceu:tungsten_steel_foil', 64, 18, [
    ['Болты из вольфрамовой стали', 'gtceu:tungsten_steel_bolt', 16, 36],
    ['Рамы из вольфрамовой стали', 'gtceu:tungsten_steel_frame', 6, 44],
    ['Листы вольфрамовой стали', 'gtceu:tungsten_steel_plate', 8, 48],
    ['Герметичная труба IV', 'gtceu:tungsten_steel_normal_fluid_pipe', 10, 45],
    ['Платиновая проводка', 'gtceu:platinum_single_wire', 12, 40]
  ]],
  ['luv_power', 'LuV', 'gtceu:luv_machine_hull', 'gtceu:rhodium_plated_palladium_rod', 64, 21, [
    ['Болты LuV', 'gtceu:rhodium_plated_palladium_bolt', 16, 42],
    ['Листы для корпусов LuV', 'gtceu:rhodium_plated_palladium_plate', 8, 53],
    ['Винты для машин LuV', 'gtceu:rhodium_plated_palladium_screw', 12, 49],
    ['Плотные фторопластовые листы', 'gtceu:polytetrafluoroethylene_plate', 12, 44],
    ['Проволока LuV', 'gtceu:niobium_titanium_single_wire', 16, 48]
  ]],
  ['zpm_power', 'ZPM', 'gtceu:zpm_machine_hull', 'gtceu:naquadah_alloy_foil', 64, 24, [
    ['Крепёж для кассет ZPM', 'gtceu:naquadah_alloy_screw', 16, 49],
    ['Наквадовые рамки', 'gtceu:naquadah_alloy_frame', 6, 53],
    ['Листы наквадового сплава', 'gtceu:naquadah_alloy_plate', 8, 57],
    ['Трубы из наквада', 'gtceu:naquadah_normal_fluid_pipe', 10, 54],
    ['Полибензимидазольные листы', 'gtceu:polybenzimidazole_plate', 12, 50]
  ]],
  ['uv_power', 'UV', 'gtceu:uv_machine_hull', 'gtceu:darmstadtium_rod', 64, 27, [
    ['Крепёж из дармштадтия', 'gtceu:darmstadtium_bolt', 16, 55],
    ['Кольца для цеха UV', 'gtceu:darmstadtium_ring', 12, 61],
    ['Дармштадтиевые пластины', 'gtceu:darmstadtium_plate', 8, 64],
    ['Силовая проволока UV', 'gtceu:enriched_naquadah_trinium_europium_duranide_single_wire', 12, 64],
    ['Оптика для сети', 'ae2:fluix_glass_cable', 24, 53]
  ]],
  ['post_uv_operations', 'После UV', 'gtceu:gregsingularity_post_uv_supply_sync_record', 'gtceu:neutronium_rod', 64, 30, [
    ['Нейтрониевые рамы', 'gtceu:neutronium_frame', 6, 74],
    ['Нейтрониевый крепёж', 'gtceu:neutronium_bolt', 16, 68],
    ['Пластины из нейтрония', 'gtceu:neutronium_plate', 8, 80],
    ['Катушки проводки линии снабжения', 'gtceu:tungsten_steel_single_wire', 24, 69],
    ['Расходные шаблоны ME', 'ae2:blank_pattern', 24, 63]
  ]]
];

const extraOffers = {
  start: [
    ['Печёный картофель', 'minecraft:baked_potato', 8, 6],
    ['Морковь', 'minecraft:carrot', 6, 6],
    ['Яблоки', 'minecraft:apple', 6, 7],
    ['Перья', 'minecraft:feather', 8, 6],
    ['Бумага', 'minecraft:paper', 12, 7],
    ['Лестницы', 'minecraft:ladder', 16, 7],
    ['Дубовые заборы', 'minecraft:oak_fence', 16, 8],
    ['Белая шерсть', 'minecraft:white_wool', 8, 8],
    ['Глиняные комки', 'minecraft:clay_ball', 8, 7],
    ['Гравий', 'minecraft:gravel', 24, 7]
  ],
  steam: [
    ['Бронзовые болты', 'gtceu:bronze_bolt', 16, 10],
    ['Бронзовые прутки', 'gtceu:bronze_rod', 10, 11],
    ['Малые бронзовые трубы', 'gtceu:bronze_small_fluid_pipe', 12, 10],
    ['Медные кольца', 'gtceu:copper_ring', 12, 9],
    ['Медные винты', 'gtceu:copper_screw', 16, 10],
    ['Оловянные пластинки', 'gtceu:tin_plate', 8, 12],
    ['Двойные бронзовые пластины', 'gtceu:double_bronze_plate', 4, 13],
    ['Кирпичи', 'minecraft:brick', 16, 9],
    ['Стекло', 'minecraft:glass', 16, 9],
    ['Рельсы для стройки', 'minecraft:rail', 16, 10]
  ],
  lv: [
    ['Стальные кольца', 'gtceu:steel_ring', 12, 15],
    ['Стальные винты', 'gtceu:steel_screw', 16, 15],
    ['Стальные пластины', 'gtceu:steel_plate', 8, 19],
    ['Малые стальные трубы', 'gtceu:steel_small_fluid_pipe', 12, 17],
    ['Резиновые листы', 'gtceu:rubber_plate', 8, 19],
    ['Резиновая фольга', 'gtceu:rubber_foil', 16, 13],
    ['Оловянная фольга', 'gtceu:tin_foil', 16, 13],
    ['Медные пластины', 'gtceu:copper_plate', 8, 15],
    ['Медные прутки', 'gtceu:copper_rod', 12, 14],
    ['Стеклянные панели', 'minecraft:glass_pane', 24, 11]
  ],
  mv: [
    ['Алюминиевые пластины', 'gtceu:aluminium_plate', 8, 23],
    ['Алюминиевые прутки', 'gtceu:aluminium_rod', 10, 20],
    ['Алюминиевые кольца', 'gtceu:aluminium_ring', 12, 20],
    ['Алюминиевые болты', 'gtceu:aluminium_bolt', 16, 19],
    ['Алюминиевые трубы', 'gtceu:aluminium_normal_fluid_pipe', 8, 23],
    ['Малые полиэтиленовые трубы', 'gtceu:polyethylene_small_fluid_pipe', 12, 21],
    ['Красная пыль', 'minecraft:redstone', 24, 18],
    ['Оптический кабель ME', 'ae2:fluix_glass_cable', 12, 24],
    ['Редстоун-факелы', 'minecraft:redstone_torch', 12, 16],
    ['Стекло для электроники', 'ae2:quartz_glass', 12, 21]
  ],
  hv_foundry: [
    ['Нержавеющие рамы', 'gtceu:stainless_steel_frame', 6, 31],
    ['Нержавеющие прутки', 'gtceu:stainless_steel_rod', 10, 24],
    ['Нержавеющие винты', 'gtceu:stainless_steel_screw', 16, 23],
    ['Нержавеющие кольца', 'gtceu:stainless_steel_ring', 12, 23],
    ['Малые нержавеющие трубы', 'gtceu:stainless_steel_small_fluid_pipe', 12, 24],
    ['Канталовые прутки', 'gtceu:kanthal_rod', 12, 30],
    ['Золотая фольга', 'gtceu:gold_foil', 12, 25],
    ['Цветной кабель ME', 'ae2:fluix_covered_cable', 16, 30],
    ['Нержавеющие двойные пластины', 'gtceu:double_stainless_steel_plate', 4, 30],
    ['Золотые прутки', 'gtceu:gold_rod', 12, 25]
  ],
  ev_power: [
    ['Титановые рамы', 'gtceu:titanium_frame', 6, 41],
    ['Титановые винты', 'gtceu:titanium_screw', 16, 32],
    ['Большие титановые трубы', 'gtceu:titanium_large_fluid_pipe', 8, 33],
    ['Двойные титановые пластины', 'gtceu:double_titanium_plate', 4, 39],
    ['Малые титановые трубы', 'gtceu:titanium_small_fluid_pipe', 12, 34],
    ['Стальные рамы', 'gtceu:steel_frame', 10, 30],
    ['Алюминиевая фольга', 'gtceu:aluminium_foil', 24, 27],
    ['Изолированный медный кабель ×4', 'gtceu:copper_quadruple_cable', 8, 36],
    ['Оптическое волокно ME', 'ae2:quartz_fiber', 24, 30],
    ['Плотное стекло ME', 'ae2:quartz_vibrant_glass', 12, 35]
  ],
  iv_power: [
    ['Вольфрамостальные прутки', 'gtceu:tungsten_steel_rod', 10, 37],
    ['Вольфрамостальные винты', 'gtceu:tungsten_steel_screw', 16, 37],
    ['Вольфрамостальные кольца', 'gtceu:tungsten_steel_ring', 12, 38],
    ['Двойные вольфрамостальные пластины', 'gtceu:double_tungsten_steel_plate', 4, 46],
    ['Малые трубы из вольфрамовой стали', 'gtceu:tungsten_steel_small_fluid_pipe', 12, 40],
    ['Платиновая фольга', 'gtceu:platinum_foil', 12, 41],
    ['Плотные кабели ME', 'ae2:fluix_covered_dense_cable', 8, 43],
    ['Плотные кварцевые блоки', 'ae2:quartz_block', 12, 35],
    ['Титановый крепёж', 'gtceu:titanium_bolt', 24, 31],
    ['Титановые трубопроводы', 'gtceu:titanium_normal_fluid_pipe', 16, 36]
  ],
  luv_power: [
    ['Болты из нержавейки', 'gtceu:stainless_steel_bolt', 24, 39],
    ['Кольца LuV', 'gtceu:rhodium_plated_palladium_ring', 12, 43],
    ['Титановые рамы', 'gtceu:titanium_frame', 10, 40],
    ['Двойные листы LuV', 'gtceu:double_rhodium_plated_palladium_plate', 4, 52],
    ['Ниобий-титановая фольга', 'gtceu:niobium_titanium_foil', 16, 45],
    ['Вольфрамостальные прутки', 'gtceu:tungsten_steel_rod', 20, 45],
    ['Трубы из вольфрамовой стали', 'gtceu:tungsten_steel_normal_fluid_pipe', 16, 47],
    ['Листы вольфрамовой стали', 'gtceu:tungsten_steel_plate', 12, 46],
    ['Политетрафторэтиленовая фольга', 'gtceu:polytetrafluoroethylene_foil', 20, 43],
    ['Умные кабели ME', 'ae2:fluix_smart_cable', 12, 51]
  ],
  zpm_power: [
    ['Болты из наквадового сплава', 'gtceu:naquadah_alloy_bolt', 16, 49],
    ['Кольца из наквадового сплава', 'gtceu:naquadah_alloy_ring', 12, 50],
    ['Двойные листы наквадового сплава', 'gtceu:double_naquadah_alloy_plate', 4, 57],
    ['Малые трубы из наквада', 'gtceu:naquadah_small_fluid_pipe', 12, 53],
    ['Прутки из наквадового сплава', 'gtceu:naquadah_alloy_rod', 12, 52],
    ['Фторопластовые листы', 'gtceu:polytetrafluoroethylene_plate', 16, 45],
    ['Палладиевые листы LuV', 'gtceu:rhodium_plated_palladium_plate', 12, 51],
    ['Ниобий-титановая проводка', 'gtceu:niobium_titanium_single_wire', 24, 54],
    ['Плотные умные кабели ME', 'ae2:fluix_smart_dense_cable', 8, 54],
    ['Шаблоны для автокрафта', 'ae2:blank_pattern', 16, 43]
  ],
  uv_power: [
    ['Наквадовые рамы', 'gtceu:naquadah_alloy_frame', 12, 57],
    ['Двойные листы наквадового сплава', 'gtceu:double_naquadah_alloy_plate', 8, 57],
    ['Дармштадтиевые винты', 'gtceu:darmstadtium_screw', 16, 57],
    ['Двойные пластины из дармштадтия', 'gtceu:double_darmstadtium_plate', 4, 62],
    ['Листы наквадового сплава', 'gtceu:naquadah_alloy_plate', 16, 58],
    ['Болты из наквадового сплава', 'gtceu:naquadah_alloy_bolt', 24, 53],
    ['Трубы из наквада', 'gtceu:naquadah_normal_fluid_pipe', 16, 59],
    ['Полибензимидазольные листы', 'gtceu:polybenzimidazole_plate', 20, 55],
    ['Умный кабель большой ёмкости', 'ae2:fluix_smart_dense_cable', 12, 59],
    ['Кварцевое стекло ME', 'ae2:quartz_glass', 32, 43]
  ],
  post_uv_operations: [
    ['Нейтрониевые винты', 'gtceu:neutronium_screw', 16, 68],
    ['Малые нейтрониевые трубы', 'gtceu:neutronium_small_fluid_pipe', 10, 71],
    ['Нейтрониевые трубы', 'gtceu:neutronium_normal_fluid_pipe', 10, 74],
    ['Двойные нейтрониевые пластины', 'gtceu:double_neutronium_plate', 4, 78],
    ['Проводка сплава UV', 'gtceu:enriched_naquadah_trinium_europium_duranide_single_wire', 24, 74],
    ['Рамы из наквадового сплава', 'gtceu:naquadah_alloy_frame', 12, 73],
    ['Дармштадтиевые пластины', 'gtceu:darmstadtium_plate', 16, 76],
    ['Наквадовые трубопроводы', 'gtceu:naquadah_normal_fluid_pipe', 24, 69],
    ['Плотные кабели ME', 'ae2:fluix_smart_dense_cable', 16, 67],
    ['Усиленное стекло ME', 'ae2:quartz_vibrant_glass', 32, 60]
  ]
};

const industrialOffers = {
  "steam": [
    [
      "Паровой кузнечный молот",
      "gtceu:lp_steam_forge_hammer",
      1,
      66
    ],
    [
      "Паровая дробилка",
      "gtceu:lp_steam_macerator",
      1,
      70
    ],
    [
      "Паровой компрессор",
      "gtceu:lp_steam_compressor",
      1,
      78
    ],
    [
      "Паровая сплавная печь",
      "gtceu:lp_steam_alloy_smelter",
      1,
      84
    ],
    [
      "Герметичный стык котла",
      "gtceu:gregsingularity_sealed_boiler_joint",
      2,
      28
    ]
  ],
  "lv": [
    [
      "Базовая электронная схема",
      "gtceu:basic_electronic_circuit",
      2,
      30
    ],
    [
      "Печатная смоляная плата",
      "gtceu:resin_printed_circuit_board",
      4,
      30
    ],
    [
      "Мотор LV",
      "gtceu:lv_electric_motor",
      2,
      42
    ],
    [
      "Конвейер LV",
      "gtceu:lv_conveyor_module",
      2,
      46
    ],
    [
      "Вакуумные лампы",
      "gtceu:vacuum_tube",
      6,
      22
    ]
  ],
  "mv": [
    [
      "Улучшенная электронная схема",
      "gtceu:good_electronic_circuit",
      2,
      48
    ],
    [
      "Печатная фенольная плата",
      "gtceu:phenolic_printed_circuit_board",
      4,
      44
    ],
    [
      "Мотор MV",
      "gtceu:mv_electric_motor",
      2,
      52
    ],
    [
      "Насос MV",
      "gtceu:mv_electric_pump",
      2,
      57
    ]
  ],
  "hv_foundry": [
    [
      "Продвинутая интегральная схема",
      "gtceu:advanced_integrated_circuit",
      2,
      68
    ],
    [
      "Мотор HV",
      "gtceu:hv_electric_motor",
      2,
      76
    ],
    [
      "Насос HV",
      "gtceu:hv_electric_pump",
      2,
      80
    ]
  ],
  "ev_power": [
    [
      "Нанопроцессор",
      "gtceu:nano_processor",
      2,
      94
    ],
    [
      "Мотор EV",
      "gtceu:ev_electric_motor",
      2,
      104
    ],
    [
      "Терминал шаблонов ME",
      "ae2:pattern_encoding_terminal",
      1,
      95
    ]
  ],
  "iv_power": [
    [
      "Квантовый процессор",
      "gtceu:quantum_processor",
      2,
      116
    ],
    [
      "Мотор IV",
      "gtceu:iv_electric_motor",
      2,
      134
    ],
    [
      "Манипулятор IV",
      "gtceu:iv_robot_arm",
      2,
      145
    ]
  ],
  "luv_power": [
    [
      "Кристальный процессор",
      "gtceu:crystal_processor",
      2,
      155
    ],
    [
      "Мотор LuV",
      "gtceu:luv_electric_motor",
      2,
      170
    ]
  ],
  "zpm_power": [
    [
      "Биопроцессор",
      "gtceu:wetware_processor",
      2,
      192
    ],
    [
      "Мотор ZPM",
      "gtceu:zpm_electric_motor",
      2,
      213
    ],
    [
      "Манипулятор ZPM",
      "gtceu:zpm_robot_arm",
      2,
      235
    ]
  ],
  "uv_power": [
    [
      "Мотор UV",
      "gtceu:uv_electric_motor",
      2,
      246
    ],
    [
      "Насос UV",
      "gtceu:uv_electric_pump",
      2,
      258
    ],
    [
      "Манипулятор UV",
      "gtceu:uv_robot_arm",
      2,
      270
    ]
  ],
  "post_uv_operations": [
    [
      "Полевой генератор UV",
      "gtceu:uv_field_generator",
      1,
      275
    ],
    [
      "Вычислительный передатчик",
      "gtceu:computation_transmitter_hatch",
      1,
      295
    ]
  ]
};

const tierValue = new Map(shelves.map(([chapter], index) => [chapter, Math.min(18, 2 + 2 * index)]));

// Early side chapters run alongside the start and steam shelves, so they pay like the start shelf.
// At 5 tokens a quest, woodworking and drawers alone used to fund every steam machine in the shop.
export const sideChapters = new Set(['woodworking', 'drawers', 'masonry', 'forestry', 'gregcrops', 'railway']);
export const sideChapterBase = 1;
export const otherChapterBase = 5;
// A machine or part from an industrial offer is sold only after the player obtained one in its chapter.
export const industrialProducts = new Map(Object.entries(industrialOffers)
  .flatMap(([chapter, offers]) => offers.map(([, id]) => [chapter + '|' + id, {chapter, id}])));

function chapterBase(chapter) {
  if (tierValue.has(chapter)) return tierValue.get(chapter);
  if (chapter.startsWith('post_uv') || chapter === 'final_operation') return 18;
  return sideChapters.has(chapter) ? sideChapterBase : otherChapterBase;
}

export function buildFactoryShop({ add, find, item, chapters, check }) {
  const shop = 'factory_shop';
  chapters.set(shop, {filename: shop, title: 'Заводской магазин', icon: factoryToken, quests: []});
  const unlock = add(shop, 'shop-counter', 'Заводская касса',
    'Жетоны начисляются за задания. Выбери товар, сдай указанное число жетонов и забери покупку. Столы снабжения открываются с соответствующим тиром.',
    [], [check()], [], {position: {x: -2.5, y: 0}, properties: {icon: factoryToken, size: 1.25}});
  const products = new Set(shelves.flatMap(([chapter, , , , , , offers]) =>
    [...offers, ...extraOffers[chapter], ...(industrialOffers[chapter] ?? [])].map(([, id]) => id)));
  shelves.forEach(([chapter, title, stageItem, contractItem, count, pay, offers], row) => {
    const stage = find(chapter, stageItem);
    const y = (row - (shelves.length - 1) / 2) * 6.1;
    const shelf = add(shop, 'shop-shelf-' + chapter, 'Снабжение ' + title,
      'Здесь продаются расходники и детали для уже открытого этапа. Следующий стол снабжения появится после своего этапа.',
      [unlock, stage], [check()], [], {position: {x: 0, y}, properties: {icon: stageItem}});
    const stock = [...offers, ...extraOffers[chapter], ...(industrialOffers[chapter] ?? [])];
    if (new Set(stock.map(([, id]) => id)).size !== stock.length) {
      throw new Error('Duplicate shop product in ' + chapter);
    }
    stock.forEach(([name, id, quantity, cost], index) => {
      let firstBuilt = null;
      if (industrialProducts.has(chapter + '|' + id)) {
        try { firstBuilt = find(chapter, id); } catch { firstBuilt = null; }
      }
      add(shop, 'shop-buy-' + chapter + '-' + id.split(':')[1], name + ' ×' + quantity,
        'Цена: ' + cost + ' жет. После оплаты нажми кнопку получения. Следующая покупка доступна через 10 секунд.',
        firstBuilt ? [shelf, firstBuilt] : [shelf], [{...item(factoryToken, cost), consume_items: true}], [item(id, quantity)], {
          position: {x: 2.2 + (index % 5) * 1.85, y: y + Math.floor(index / 5) * 1.65},
          properties: {storePurchase: true, repeatSeconds: 10, icon: id}
        });
    });
    if (products.has(contractItem)) throw new Error('Shop contract buys a shop product: ' + contractItem);
    add(chapter, 'shop-contract-' + chapter, 'Заказ снабжения ' + title,
      'Сдай партию через книгу заданий. Заказчик забирает материалы и платит ' + pay + ' жет. Повторный заказ появится через 5 минут.',
      [stage, unlock], [{...item(contractItem, count), consume_items: true}], [item(factoryToken, pay)], {
        properties: {tokenPay: pay, repeatSeconds: 300}
      });
  });
}

export function useTokenRewards(chapters, item) {
  for (const [chapter, data] of chapters) {
    for (const quest of data.quests) {
      if (quest.storePurchase) continue;
      const base = chapterBase(chapter);
      const work = quest.tasks.some(task => task.type === 'structure' || task.type === 'dimension') ? 2 : 0;
      const supplied = Math.min(4, Math.max(0, (quest.rewards?.length ?? 0) - 1) + Math.max(0, quest.tasks.length - 1));
      quest.rewards = [item(factoryToken, quest.tokenPay ?? (base + work + supplied))];
    }
  }
}
