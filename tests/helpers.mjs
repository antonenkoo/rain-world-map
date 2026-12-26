import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// Classic browser scripts: run them in a sandbox and read their top-level names, const included.
export function loadScripts(names, ...files) {
  const context = vm.createContext({ console, URLSearchParams });
  for (const f of files) vm.runInContext(read(f), context, { filename: f });
  return vm.runInContext(`({ ${names.join(', ')} })`, context);
}

export const slugcats = JSON.parse(read('slugcats.json'));
export const maps = Object.entries(slugcats).flatMap(([slug, s]) => Object.keys(s.regions).map((region) => ({ slug, region })));

export async function pool(items, size, fn) {
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]); }
  }));
  return out;
}
