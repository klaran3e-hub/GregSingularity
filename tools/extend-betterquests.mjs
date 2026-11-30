import {readFile, writeFile} from 'node:fs/promises';
import {expandAddonRoutes} from './quest-addon-expansion.mjs';
import {expandOperationsHandbook} from './quest-operations-handbook.mjs';
import {buildFactoryShop, useTokenRewards} from './quest-factory-shop.mjs';

const [input, registryPath, output] = process.argv.slice(2);
if (!input || !registryPath || !output) {
  throw new Error('Usage: node extend-betterquests.mjs SOURCE_JSON REGISTRY_JSON OUTPUT_JSON');
}

const book = JSON.parse(await readFile(input, 'utf8'));
const registry = JSON.parse(await readFile(registryPath, 'utf8'));
const items = new Set(registry.allItems);
const fluids = new Set(registry.allFluids);
const chapters = new Map(book.chapters.map(chapter => [chapter.filename, chapter]));
const quests = new Map(book.chapters.flatMap(chapter => chapter.quests.map(quest => [quest.id, quest])));

const retiredSuits = {
  'ad_astra:space_helmet': 'ad_astra:gregsingularity_eva_helmet',
  'ad_astra:space_suit': 'ad_astra:gregsingularity_eva_chest',
  'ad_astra:space_pants': 'ad_astra:gregsingularity_eva_leggings',
  'ad_astra:space_boots': 'ad_astra:gregsingularity_eva_boots',
  'ad_astra:netherite_space_helmet': 'ad_astra:gregsingularity_refractory_helmet',
  'ad_astra:netherite_space_suit': 'ad_astra:gregsingularity_refractory_chestplate',
  'ad_astra:netherite_space_pants': 'ad_astra:gregsingularity_refractory_leggings',
  'ad_astra:netherite_space_boots': 'ad_astra:gregsingularity_refractory_boots',
  'ad_astra:jet_suit_helmet': 'ad_astra:gregsingularity_pressure_helmet',
  'ad_astra:jet_suit': 'ad_astra:gregsingularity_pressure_chestplate',
  'ad_astra:jet_suit_pants': 'ad_astra:gregsingularity_pressure_leggings',
  'ad_astra:jet_suit_boots': 'ad_astra:gregsingularity_pressure_boots'
};
for (const quest of quests.values()) {
  for (const stack of [...quest.tasks, ...(quest.rewards ?? [])]) {
    if (typeof stack.item === 'string' && retiredSuits[stack.item]) stack.item = retiredSuits[stack.item];
  }
}
function require(quest, prerequisite) {
  if (!quests.has(quest) || !quests.has(prerequisite)) throw new Error('Unknown quest dependency');
  const dependencies = quests.get(quest).dependencies;
  if (!dependencies.includes(prerequisite)) dependencies.push(prerequisite);
}

const gt = (name, count = 1) => item(`gtceu:${name}`, count);
const item = (id, count = 1) => ({type: 'item', item: id, count});
const fluid = (id, amount) => ({type: 'fluid', fluid: id, amount});
const check = () => ({type: 'checkbox'});
const added = [];

function find(chapter, id) {
  const matches = chapters.get(chapter).quests.filter(quest => quest.tasks.some(task => task.item === id));
  if (!matches.length) throw new Error(`No anchor for ${id} in ${chapter}`);
  return matches[0].id;
}

function position(chapter, parent) {
  const directions = [0.62, -0.62, 1.35, -1.35, 0, 2.1, -2.1, Math.PI];
  for (let radius = 1.65; radius <= 24; radius += 0.55) {
    for (const angle of directions) {
      const x = parent.x + radius * Math.cos(angle);
      const y = parent.y + radius * Math.sin(angle);
      const crowded = chapter.quests.some(quest => {
        const gap = (quest.size ?? 1) * 0.48 + 0.7;
        return Math.abs(quest.x - x) < gap && Math.abs(quest.y - y) < gap;
      });
      if (!crowded) return {x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000};
    }
  }
  throw new Error(`No space near ${parent.id} in ${chapter.filename}`);
}

function add(chapterName, key, title, description, dependencies, tasks, rewards = [], settings = {}) {
  const chapter = chapters.get(chapterName);
  const id = `addons/${key}`;
  const local = dependencies.find(parent => chapter.quests.some(quest => quest.id === parent));
  const anchor = quests.get(local) ?? chapter.quests[0];
  if (quests.has(id) || dependencies.some(parent => !quests.has(parent))) throw new Error(`Invalid dependencies for ${id}`);
  for (const stack of [...tasks, ...rewards]) {
    if (stack.type === 'item' && !items.has(stack.item)) throw new Error(`Unknown item ${stack.item} in ${id}`);
    if (stack.type === 'fluid' && !fluids.has(stack.fluid)) throw new Error(`Unknown fluid ${stack.fluid} in ${id}`);
  }
  const coords = settings.position ?? position(chapter, anchor);
  const next = {id, title, description: [description], ...coords,
    shape: 'circle', size: 1, optional: true, dependencies, tasks, rewards, ...settings.properties};
  chapter.quests.push(next);
  quests.set(id, next);
  added.push(id);
  return id;
}

const table = find('start', 'minecraft:crafting_table');
const station = add('start', 'workbench', 'Верстак со складом',
  'Поставь верстак рядом с сундуком или бочкой. Ячейки соседнего хранилища появятся справа или слева от сетки крафта.',
  [table], [item('craftingstation:crafting_station')], [item('minecraft:stick', 4)]);
add('start', 'sort-grid', 'Порядок в сетке',
  'На верстаке с Crafting Tweaks можно повернуть рецепт, разложить ингредиенты поровну или вернуть их в инвентарь.',
  [station], [check()]);
add('start', 'find-item', 'Поиск по сундукам',
  'Наведи курсор на нужный предмет в инвентаре или JEI и нажми клавишу поиска FindMe. Частицы покажут ближайшие хранилища с этим предметом.',
  [table], [check()]);
add('masonry', 'xtones', 'Плитка для цеха',
  'Сделай партию плиток из каменной кладки и раствора. Камнерезом выбери нужный рисунок для стен или разметки пола.',
  [find('masonry', 'minecraft:stone_bricks')], [item('xtonesreworked:xtone_tile', 8)], [item('minecraft:stone_bricks', 4)]);

const backpackTiers = [
  ['backpack', 'Рюкзак на 27 ячеек', 'Сшей рюкзак из кожи и шнура. Его можно открыть в инвентаре или поставить рядом с рабочим местом.', table, 'minecraft:leather'],
  ['copper_backpack', 'Медное усиление', 'Обшей старый рюкзак медными пластинами. Вещи в нём перейдут на следующий уровень вместе с рюкзаком.', null, 'gtceu:copper_plate'],
  ['iron_backpack', 'Железный каркас', 'Собери каркас из железа и бронзы, чтобы освободить больше места для руды и топлива.', null, 'gtceu:iron_plate'],
  ['gold_backpack', 'Золотой рюкзак', 'Поставь в раму поршень LV. Этот рюкзак пригодится для дальних выездов за нефтью и рудами.', find('lv', 'gtceu:lv_ore_washer'), 'gtceu:gold_plate'],
  ['diamond_backpack', 'Алмазный рюкзак', 'Для следующего каркаса потребуются поршень HV и алмазные пластины. Содержимое переносится при улучшении.', find('hv_foundry', 'gtceu:hv_centrifuge'), 'gtceu:diamond_plate'],
  ['netherite_backpack', 'Рюкзак для экспедиций', 'Собери последнюю раму из вольфрамовой стали, незерита и поршня IV. Возьми её на рейс за рудой.', find('iv_power', 'gtceu:iv_machine_hull'), 'gtceu:tungsten_steel_plate']
];
let lastBag;
for (const [id, name, desc, tier, reward] of backpackTiers) {
  lastBag = add('drawers', id, name, desc, [lastBag, tier].filter(Boolean),
    [item(`sophisticatedbackpacks:${id}`)], [item(reward)]);
}

const forge = add('steam', 'steam-foundry', 'Паровая литейная',
  'Собери литейную из паровой печи сплавов и ковочного молота. Подведи пар и проверь структуру в JEI перед первой загрузкой.',
  [find('steam', 'gtceu:lp_steam_alloy_smelter')], [item('steamadditions:steam_foundry')], [gt('bronze_plate', 2)]);
const sep = add('steam', 'steam-separator', 'Паровой сепаратор',
  'Собери сепаратор после парового дробления. Для его работы пригодятся запас пара и отдельная ёмкость под продукты разделения.',
  [forge, find('steam', 'gtceu:lp_steam_macerator')], [item('steamadditions:steam_separator')], [gt('bronze_normal_fluid_pipe', 2)]);
const wash = add('lv', 'steam-washer', 'Промывка большой партии',
  'Используй промывочную машину LV при сборке паровой промывки. Проложи отдельный ввод воды и проверь выходы перед загрузкой руды.',
  [find('lv', 'gtceu:lv_ore_washer'), sep], [item('gtse:steam_ore_washer')], [gt('bronze_large_fluid_pipe')]);
add('lv', 'steam-mixer', 'Смеситель на паровой магистрали',
  'Собери паровой смеситель из смесителя LV и литейной. Выдели под него отдельную ветку, если давление падает при работе двух установок.',
  [find('lv', 'gtceu:lv_mixer'), forge], [item('gtse:steam_mixer')], [gt('bronze_rotor')]);
add('hv_foundry', 'steam-centrifuge', 'Паровая центрифуга большой партии',
  'Используй центрифугу HV и паровой сепаратор. Для стабильного цикла подавай пар через отдельный ввод.',
  [find('hv_foundry', 'gtceu:hv_centrifuge'), sep], [item('gtse:steam_centrifuge')], [gt('stainless_steel_rotor')]);
const ivArray = add('iv_power', 'iv-array', 'Массив станков IV',
  'Установи однотипные машины в массив и подведи питание под их суммарную нагрузку. Начни с одной машины и проверь настройки входов.',
  [find('iv_power', 'gtceu:iv_machine_hull')], [item('gtse:iv_processing_array')], [gt('tungsten_steel_plate', 2)]);
add('luv_power', 'luv-array', 'Массив станков LuV',
  'Замени массив IV и добавь опорный кристалл Гласио. До полной загрузки проверь ток и место для выходов.',
  [find('luv_power', 'ad_astra:gregsingularity_glacio_reference_crystal'), ivArray], [item('gtse:luv_processing_array')], [gt('rhodium_plated_palladium_plate', 2)]);

const me = find('me_network', 'ae2:energy_acceptor');
const provider = find('me_network', 'ae2:pattern_provider');
const cards = add('me_network', 'circuit-card', 'Схема в шаблоне',
  'Вставь карту в поставщик шаблонов для машины GregTech с программируемой схемой. Для каждого шаблона задай номер, который показан в JEI.',
  [provider], [item('pccard:card_programmed_circuit')], [item('ae2:blank_pattern', 2)]);
add('me_network', 'recipe-tree', 'Дерево автокрафта',
  'Закажи деталь с вложенными рецептами. Открой дерево крафта и проследи, из какой ветки заказ ждёт недостающий ресурс.',
  [provider, cards], [check()]);
const analyser = add('me_network', 'network-audit', 'Трассировка ME-сети',
  'Подключись анализатором к кабелю. Найди участок, на котором заканчиваются каналы, и проверь сеть после перестройки.',
  [me], [item('ae2netanalyser:network_analyser')], [item('ae2:quartz_fiber', 2)]);
add('me_network', 'toggle-view', 'Съёмный фильтр терминала',
  'Настрой ячейку просмотра на один тип ресурса и проверь переключатель в терминале.',
  [analyser], [item('ae2_toggleable_view_cell:toggleable_view_cell')], [item('ae2:logic_processor')]);

const pattern = add('me_network', 'pattern-p2p', 'Подача шаблонов по P2P',
  'Собери туннель на HV. Свяжи вход с выходом картой памяти и отправь один заказ к удалённому станку.',
  [provider, find('hv_foundry', 'gtceu:hv_centrifuge')], [item('mae2:pattern_p2p_tunnel')], [item('ae2:memory_card')]);
add('me_network', 'pattern-multi-p2p', 'Несколько выходов шаблонов',
  'На EV собери многоканальный вариант. Проверь, что после разделения заказа каждый станок возвращает продукт в ME.',
  [pattern, find('ev_power', 'gtceu:ev_machine_hull')], [item('mae2:pattern_multi_p2p_tunnel')], [item('ae2:engineering_processor')]);
const eu = add('me_network', 'eu-p2p', 'EU по туннелю ME',
  'Подведи EU к объявленному входу туннеля EV и свяжи выход. Напряжение и число ампер должны подходить подключённой машине.',
  [pattern, find('ev_power', 'gtceu:ev_machine_hull')], [item('mae2:eu_p2p_tunnel')], [gt('titanium_plate')]);
add('me_network', 'eu-multi-p2p', 'Распределение EU по цеху',
  'На IV собери туннель с несколькими выходами и проверь питание каждого выхода под нагрузкой.',
  [eu, ivArray], [item('mae2:eu_multi_p2p_tunnel')], [gt('tungsten_steel_plate')]);
for (const [id, title, desc] of [
  ['insert_card', 'Импорт через переносной терминал', 'Установи карту и проверь возврат предмета из инвентаря в ME.'],
  ['export_card', 'Экспорт через переносной терминал', 'Установи карту экспорта. Проверь, что выбранный предмет попадает в нужную ячейку инвентаря.']
]) add('me_network', id, title, desc, [analyser, find('ev_power', 'gtceu:ev_machine_hull')],
  [item(`ae2insertexportcard:${id}`)], [item('ae2:quartz_fiber')]);

const wireless = add('me_network', 'wireless-pattern', 'Шаблоны из любой точки цеха',
  'Собери два беспроводных терминала для записи и просмотра шаблонов. Привяжи их к ME и проверь радиус от точки доступа.',
  [pattern], [item('ae2wtlib:wireless_pattern_encoding_terminal'), item('ae2wtlib:wireless_pattern_access_terminal')], [item('ae2:blank_pattern', 3)]);
const sync = find('post_uv_operations', 'gtceu:gregsingularity_post_uv_supply_sync_record');
add('me_network', 'quantum-card', 'Связь переносного терминала с базой',
  'Изготовь карту квантового моста после сверки грузовых поставок. Проверь доступ к терминалу из другой базы.',
  [wireless, sync], [item('ae2wtlib:quantum_bridge_card')], [item('ae2:engineering_processor', 2)]);

const europa = find('zpm_power', 'ad_astra:gregsingularity_zpm_europa_datum');
const uv = find('uv_power', 'gtceu:uv_machine_hull');
const distribution = find('post_uv_distribution', 'gtceu:gregsingularity_distribution_load_fingerprint');
const final = find('final_operation', 'gtceu:gregsingularity_final_test_load');
let cells = add('me_network', 'accumulation-processor', 'Процессор для больших дисков',
  'Используй привезённые с Европы данные и напечатанный оттиск для первого процессора накопления.',
  [pattern, europa], [item('megacells:accumulation_processor')], [item('ae2:printed_silicon', 2)]);
for (const [size, gate, metal] of [
  ['1m', europa, 'naquadah_alloy_plate'], ['4m', europa, 'naquadah_alloy_plate'], ['16m', sync, 'darmstadtium_plate'],
  ['64m', sync, 'darmstadtium_plate'], ['256m', distribution, 'neutronium_plate']
]) {
  cells = add('me_network', `cells-${size}`, `Компонент диска ${size.toUpperCase()}`,
    'Собери следующий компонент из трёх младших. Для готового диска выбери корпус по типу ресурса и дождись завершения заказа в ME.',
    [cells, gate], [item(`megacells:cell_component_${size}`)], [gt(metal)]);
}
add('me_network', 'bulk-cell', 'Диск под массовое сырьё',
  'Собери компонент Bulk Cell. Отведи диск под один ресурс с большим оборотом, например руду, уголь или камень.',
  [cells, sync], [item('megacells:bulk_cell_component')], [item('ae2:engineering_processor', 2)]);

const bind = add('zpm_power', 'wireless-eu-binding', 'Ключ беспроводного питания',
  'Собери инструмент привязки на ZPM. Выбери один накопитель как источник и проверь направление потока на приёмнике.',
  [europa], [item('gtmthings:wireless_energy_binding_tool')], [gt('naquadah_alloy_plate')]);
add('uv_power', 'wireless-hatch', 'Приёмник питания UV',
  'Привяжи беспроводной ввод UV к источнику и проверь лимит тока, прежде чем переносить линию.',
  [uv, bind], [item('gtmthings:uv_2a_wireless_energy_input_hatch')], [gt('darmstadtium_plate')]);
add('final_operation', 'wireless-logistics', 'Удалённая подача после испытаний',
  'Настрой крышки передачи предметов и жидкостей. Для проверки оставь одну выделенную линию на каждый тип груза и сравни вход с выходом.',
  [final, bind], [item('gtmthings:wireless_item_transfer_cover'), item('gtmthings:wireless_fluid_transfer_cover')], [gt('naquadah_alloy_plate', 2)]);
add('final_operation', 'steam-miner', 'Паровая добыча промышленной партии',
  'Собери паровой бур после испытания силовой нагрузки. Предусмотри запас бура и выведи руду в отдельную линию дробления.',
  [final, wash], [item('gtse:steam_void_miner')], [gt('naquadah_alloy_plate', 2)]);

const dehydration = add('zpm_power', 'dehydrator', 'Обезвоживание растворов',
  'Используй узел Европы и четыре станка ZPM для большого дегидратора. Отведи один резервуар под очищенный раствор.',
  [europa], [item('gtnn:large_dehydrator')], [gt('naquadah_alloy_plate', 2)]);
const plant = add('post_uv_operations', 'chemical-plant', 'Химический завод после UV',
  'Собери завод из большого дегидратора и химического реактора. Проверь катализаторные люки по структуре в JEI.',
  [sync, dehydration], [item('gtnn:exxonmobil_chemical_plant')], [gt('darmstadtium_plate', 2)]);
const solution = add('post_uv_operations', 'naquadah-solution', 'Раствор обогащённого наквада',
  'Проведи вскрытие и очистку раствора. Подключи раздельные баки для грязного раствора, очищенного раствора и отходов.',
  [plant], [fluid('gtceu:enriched_naquadah_solution', 1000)], [gt('fluorine_bucket')]);
const activator = add('post_uv_distribution', 'neutron-activator', 'Нейтронная активация топлива',
  'Собери активатор после измерения нагрузки. Сверь диапазон энергии нейтронов в JEI перед обработкой партии.',
  [distribution, solution], [item('gtnn:neutron_activator')], [gt('darmstadtium_plate', 2)]);
const excited = add('post_uv_distribution', 'activated-naquadah', 'Активированное наквадовое топливо',
  'Выведи активированное топливо из нейтронного активатора в защищённый резервуар. Оставь свободную ёмкость под отработанное топливо.',
  [activator], [fluid('gtceu:naquadah_based_liquid_fuel_excited', 1000)], [gt('naquadah_alloy_plate', 2)]);
add('final_operation', 'large-naquadah-reactor', 'Реактор на активированном топливе',
  'Собери установку после испытания силовой нагрузки. Подай активированное топливо и отдельно выведи отработанную жидкость.',
  [final, excited], [item('gtnn:large_naquadah_reactor'), fluid('gtceu:naquadah_based_liquid_fuel_depleted', 1000)], [gt('darmstadtium_plate', 2)]);

const context = { add, find, item, gt, fluid, chapters, quests, require, check };
expandAddonRoutes(context);
expandOperationsHandbook(context);
buildFactoryShop(context);
useTokenRewards(chapters, item);
book.chapters = [...chapters.values()];

const visited = new Set();
const active = new Set();
function visit(id) {
  if (visited.has(id)) return;
  if (active.has(id)) throw new Error(`Cycle at ${id}`);
  const quest = quests.get(id);
  if (!quest) throw new Error(`Missing quest ${id}`);
  active.add(id);
  for (const parent of quest.dependencies ?? []) visit(parent);
  active.delete(id);
  visited.add(id);
}
for (const id of quests.keys()) visit(id);
await writeFile(output, `${JSON.stringify(book)}\n`, 'utf8');
console.log(JSON.stringify({total: quests.size, added: added.length, chapters: chapters.size}));
