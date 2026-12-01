import {readFile, readdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {SnbtReader} from './snbt.mjs';

export async function readSnbt(path) {
  return new SnbtReader(await readFile(path, 'utf8'), path).read();
}

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node read-ftb-quest-source.mjs QUEST_FOLDER OUTPUT_JSON');

const chapterDir = join(input, 'chapters');
const files = (await readdir(chapterDir)).filter(file => file.endsWith('.snbt')).sort();
const chapters = await Promise.all(files.map(file => readSnbt(join(chapterDir, file))));
chapters.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0) || a.filename.localeCompare(b.filename));
const groups = await readSnbt(join(input, 'chapter_groups.snbt'));
const settings = await readSnbt(join(input, 'data.snbt'));

const ids = new Set();
const counts = {item: 0, fluid: 0, dimension: 0, structure: 0, checkmark: 0};
for (const chapter of chapters) {
  for (const quest of chapter.quests) {
    if (!/^[0-9A-F]{16}$/i.test(quest.id) || ids.has(quest.id)) throw new Error(`Invalid or duplicate quest ${quest.id}`);
    ids.add(quest.id);
    for (const task of quest.tasks ?? []) {
      if (!(task.type in counts)) throw new Error(`Unsupported task ${task.type} in quest ${quest.id}`);
      counts[task.type]++;
    }
  }
}

const missing = [];
for (const chapter of chapters) {
  for (const quest of chapter.quests) {
    for (const requirement of quest.dependencies ?? []) {
      if (!ids.has(requirement)) missing.push({quest: quest.id, chapter: chapter.filename, requirement});
    }
  }
}

await writeFile(output, JSON.stringify({settings, groups, chapters, missing}) + '\n', 'utf8');
console.log(JSON.stringify({chapters: chapters.length, quests: ids.size, tasks: counts, missing: missing.length}));
