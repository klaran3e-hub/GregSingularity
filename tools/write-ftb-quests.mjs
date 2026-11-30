import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const [source, previous, output] = process.argv.slice(2);
if (!source || !previous || !output) {
  throw new Error('Usage: node write-ftb-quests.mjs CURRENT_BOOK_JSON PREVIOUS_FTB_JSON QUEST_DIRECTORY');
}

const book = JSON.parse(await readFile(source, 'utf8'));
const prior = JSON.parse(await readFile(previous, 'utf8'));
const oldQuests = new Map(prior.chapters.flatMap(chapter => chapter.quests.map(quest => [quest.id, quest])));
const used = new Set();
const hexID = /^[0-9A-F]{16}$/;
const token = 'gtceu:gregsingularity_factory_token';

function allocate(category, oldId, key) {
  const id = oldId ?? ('4' + createHash('sha256').update(`gregsingularity/ftb/${category}/${key}`)
    .digest('hex').slice(0, 15).toUpperCase());
  if (!hexID.test(id) || used.has(id)) throw new Error(`Invalid or duplicate FTB ${category} ID ${id}`);
  used.add(id);
  return id;
}

const questIds = new Map();
for (const chapter of book.chapters) {
  if (!/^[a-z0-9_]+$/.test(chapter.filename)) throw new Error(`Invalid chapter name ${chapter.filename}`);
  for (const quest of chapter.quests) {
    if (questIds.has(quest.id)) throw new Error(`Duplicate source quest ${quest.id}`);
    questIds.set(quest.id, allocate('quest', hexID.test(quest.id) ? quest.id : undefined, quest.id));
  }
}

const groups = {chapter_groups: book.groups.chapter_groups.map(group => ({
  ...group, id: allocate('group', group.id, group.title)
}))};
const shopGroup = allocate('group', undefined, 'factory_shop');
groups.chapter_groups.push({id: shopGroup, title: 'Магазин'});

function dependency(id) {
  if (!questIds.has(id)) throw new Error(`Missing prerequisite ${id}`);
  return questIds.get(id);
}

function format(value, depth = 0, field = '') {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'boolean') return String(value);
  if (typeof value === 'number' && Number.isFinite(value)) {
    // Item stack counts and GregCrops scan levels are matched by NBT tag type.
    if (field === 'Count' || field === 'scan') return value + 'b';
    return String(value);
  }
  if (Array.isArray(value)) {
    if (!value.length || value.every(entry => typeof entry !== 'object')) {
      return '[' + value.map(entry => format(entry, depth)).join(', ') + ']';
    }
    const indent = '  '.repeat(depth + 1);
    return '[\n' + value.map(entry => indent + format(entry, depth + 1)).join(',\n') +
      '\n' + '  '.repeat(depth) + ']';
  }
  if (value && typeof value === 'object') {
    const indent = '  '.repeat(depth + 1);
    const fields = Object.entries(value).map(([key, entry]) =>
      indent + (/^[a-zA-Z0-9_.+-]+$/.test(key) ? key : JSON.stringify(key)) + ': ' +
      format(entry, depth + 1, key));
    return '{\n' + fields.join(',\n') + '\n' + '  '.repeat(depth) + '}';
  }
  throw new Error(`Cannot serialize ${field} to SNBT`);
}

const stats = {quests: 0, offers: 0, contracts: 0};
const topicFiles = book.chapters.map((chapter, index) => {
  const {quests, ...header} = chapter;
  const shop = chapter.filename === 'factory_shop';
  const data = {
    ...header,
    id: allocate('chapter', header.id, chapter.filename),
    order_index: header.order_index ?? index,
    ...(shop ? {group: shopGroup, default_hide_dependency_lines: true} : {}),
    quests: quests.map(quest => {
      const {id, dependencies, tasks, rewards, repeatSeconds, storePurchase, tokenPay, ...rest} = quest;
      const oldRewards = oldQuests.get(id)?.rewards ?? [];
      const item = rewards[0];
      if (!item || rewards.length !== 1 || item.type !== 'item') {
        throw new Error(`Expected a single item reward in ${id}`);
      }
      if (storePurchase) {
        if (!shop || tasks.length !== 1 || tasks[0].item !== token || !tasks[0].consume_items ||
            repeatSeconds !== 10 || item.item === token || dependencies.length !== 1) {
          throw new Error(`Broken offer ${id}`);
        }
        stats.offers++;
      } else if (item.item !== token) {
        throw new Error(`Non-token quest reward in ${id}`);
      }
      if (tokenPay) {
        if (!tasks[0].consume_items || item.count !== tokenPay || repeatSeconds !== 300) {
          throw new Error(`Broken contract ${id}`);
        }
        stats.contracts++;
      }
      stats.quests++;
      return {
        id: questIds.get(id), ...rest,
        ...(dependencies?.length ? {dependencies: dependencies.map(dependency)} : {}),
        ...(repeatSeconds ? {can_repeat: true, repeat_cooldown: repeatSeconds} : {}),
        tasks: tasks.map((task, index) => ({
          ...task, id: allocate('task', task.id, `${id}/${index}`),
          type: task.type === 'checkbox' ? 'checkmark' : task.type
        })),
        rewards: [{
          ...item, id: allocate('reward', item.id ?? oldRewards[0]?.id, `${id}/0`),
          ...(repeatSeconds ? {team_reward: true} : {})
        }]
      };
    })
  };
  return [chapter.filename + '.snbt', format(data) + '\n'];
});

// Validate references and the shop before writing any files.
const graph = new Map(book.chapters.flatMap(chapter => chapter.quests.map(quest =>
  [quest.id, quest.dependencies ?? []])));
const finished = new Set();
const visiting = new Set();
function check(id) {
  if (finished.has(id)) return;
  if (visiting.has(id)) throw new Error(`Circular FTB quest dependency at ${id}`);
  visiting.add(id);
  for (const parent of graph.get(id)) check(parent);
  visiting.delete(id);
  finished.add(id);
}
for (const id of graph.keys()) check(id);
if (!stats.offers || !stats.contracts) throw new Error('Incomplete factory shop');

const chapters = join(output, 'chapters');
await mkdir(chapters, {recursive: true});
await Promise.all([
  writeFile(join(output, 'data.snbt'), format(book.settings) + '\n'),
  writeFile(join(output, 'chapter_groups.snbt'), format(groups) + '\n'),
  ...topicFiles.map(([name, content]) => writeFile(join(chapters, name), content))
]);
console.log(JSON.stringify({chapters: topicFiles.length, ...stats}));
