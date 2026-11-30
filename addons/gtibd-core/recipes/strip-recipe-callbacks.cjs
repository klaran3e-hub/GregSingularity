const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');

const recipeCallback = /^([ \t]*)ServerEvents\.recipes\(event[ \t]*=>[ \t]*\{[ \t]*\r?\n[\s\S]*?^\1\}\)[ \t]*;?(?=\r?\n|$)/gm;
const remainingRecipeCallback = /\bServerEvents\s*\.\s*recipes\s*\(/;

function nativeServerScript(name, source) {
  const remaining = source.replace(recipeCallback, '');
  if (remainingRecipeCallback.test(remaining)) {
    throw Error('Recipe callback survived the conversion in ' + name);
  }
  // This helper is used exclusively by the removed recipe callbacks.
  if (name === 'fieldwork_processes.js' || !remaining.replace(/^\s*\/\/[^\n]*$/gm, '').trim()) {
    return null;
  }
  if (remaining.includes('global.fieldworkProcess')) {
    throw Error('The fieldwork recipe helper still has a caller in ' + name);
  }
  new vm.Script(remaining, {filename: name});
  return remaining;
}

function managedScripts(directory) {
  return fs.readdirSync(directory, {recursive: true})
    .filter(name => name.endsWith('.js') && !name.startsWith('betterquesting_'))
    .map(name => name.split(path.sep).join('/')).sort();
}

function recipeSourceDigest(directory) {
  const digest = createHash('sha256');
  for (const name of managedScripts(directory)) {
    const source = fs.readFileSync(path.join(directory, name), 'utf8').replaceAll('\r\n', '\n');
    if (name === 'fieldwork_processes.js' || remainingRecipeCallback.test(source)) {
      digest.update(name).update('\0').update(source).update('\0');
    }
  }
  return digest.digest('hex');
}

module.exports = {nativeServerScript, recipeSourceDigest};

if (require.main === module) {
  const directory = process.argv[2];
  const names = managedScripts(directory);
  let callbacks = 0;
  const retained = [];
  for (const name of names) {
    const source = fs.readFileSync(path.join(directory, name), 'utf8');
    callbacks += [...source.matchAll(recipeCallback)].length;
    if (nativeServerScript(name, source) !== null) retained.push(name);
  }
  process.stdout.write(JSON.stringify({files: names.length, callbacks, retained,
    source_sha256: recipeSourceDigest(directory)}) + '\n');
}
