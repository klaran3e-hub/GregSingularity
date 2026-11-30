import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';

const [bookPath, legacyIdsPath, outputPath] = process.argv.slice(2);
if (!bookPath || !legacyIdsPath || !outputPath) {
  throw new Error('Usage: node make-legacy-map.mjs BQ_SOURCE_JSON BQ_IDS_JSON OUTPUT_TSV');
}

const book = JSON.parse(await readFile(bookPath, 'utf8'));
const legacyIds = JSON.parse(await readFile(legacyIdsPath, 'utf8'));
const oldIds = new Set();
const newIds = new Set();
const rows = book.chapters.flatMap(chapter => chapter.quests.map(quest => {
  const oldId = legacyIds[quest.id];
  const newId = /^[0-9A-F]{16}$/.test(quest.id) ? quest.id :
    '4' + createHash('sha256').update(`gregsingularity/ftb/quest/${quest.id}`).digest('hex').slice(0, 15).toUpperCase();
  if (!Number.isInteger(oldId) || oldId <= 0 || oldIds.has(oldId) || newIds.has(newId)) {
    throw new Error(`Missing or duplicate migration ID for ${quest.id}`);
  }
  oldIds.add(oldId);
  newIds.add(newId);
  return [oldId, newId];
}));
rows.sort(([left], [right]) => left - right);
await writeFile(outputPath, rows.map(row => row.join('\t')).join('\n') + '\n', 'utf8');
console.log(`Mapped ${rows.length} Better Questing entries to FTB Quests`);
