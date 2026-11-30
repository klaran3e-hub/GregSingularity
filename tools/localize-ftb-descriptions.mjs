import {createHash} from 'node:crypto';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const [chapters, languageDir] = process.argv.slice(2);
if (!chapters || !languageDir) throw new Error('Usage: localize-ftb-descriptions.mjs CHAPTER_DIRECTORY LANGUAGE_DIRECTORY');

const texts = new Map();
const changes = new Map();
let bytesSaved = 0;
for (const name of (await readdir(chapters)).filter(name => name.endsWith('.snbt')).sort()) {
  const file = join(chapters, name);
  const original = await readFile(file, 'utf8');
  const compacted = original.replace(/^([ \t]+description: )(\[(?:"(?:[^"\\]|\\.)*"(?:, )?)*\])[, ]*$/gm, (line, prefix, values) => {
    const description = JSON.parse(values).map(text => {
      const key = 'gs.q.' + createHash('sha256').update(text).digest('hex').slice(0, 14);
      if (Buffer.byteLength(text) <= key.length + 2) return text;
      const existing = texts.get(key);
      if (existing !== undefined && existing !== text) throw new Error('Quest translation hash collision: ' + key);
      texts.set(key, text);
      bytesSaved += Buffer.byteLength(text) - key.length - 2;
      return '{' + key + '}';
    });
    const suffix = line.slice(prefix.length + values.length);
    return prefix + JSON.stringify(description, null, 0) + suffix;
  });
  if (compacted !== original) changes.set(file, compacted);
}
if (!texts.size || bytesSaved < 160_000) throw new Error('Quest text compaction is too small: ' + bytesSaved);
await mkdir(languageDir, {recursive: true});
await writeFile(join(languageDir, 'en_us.json'), JSON.stringify(Object.fromEntries(texts), null, 2) + '\n');
for (const [file, data] of changes) await writeFile(file, data);
console.log(texts.size + ' descriptions resolved locally, at least ' + bytesSaved + ' bytes saved in quest text');
