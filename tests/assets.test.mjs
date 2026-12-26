import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { root, read, loadScripts, slugcats, maps } from './helpers.mjs';

const icons = new Set(fs.readdirSync(path.join(root, 'resources/icons')));

test('every icon named in global.js exists with the same letter case', () => {
  const tables = ['icon_by_name', 'standard_placed_object_icons', 'token_icons', 'pearl_icons', 'broadcast_icons', 'mechanical_placed_object_icons', 'decorative_placed_object_icons'];
  const g = loadScripts(tables, 'global.js');
  const missing = tables.flatMap((t) => Object.entries(g[t]).filter(([, v]) => !icons.has(v + '.png')).map(([k, v]) => `${t}.${k} -> ${v}`));
  assert.deepEqual(missing, []);
});

test('every slugcat has a data source and a valid start region', () => {
  const { slugcat_url } = loadScripts(['slugcat_url'], 'js/sources.js');
  assert.equal(maps.length, 127);
  for (const [slug, s] of Object.entries(slugcats)) {
    assert.match(slugcat_url[slug] ?? '', /^https:\/\//, slug);
    assert.ok(s.regions[s.startingRegion], `${slug} starts in ${s.startingRegion}`);
  }
});

test('local files referenced by the pages exist', () => {
  for (const page of ['map.html', 'index.html']) {
    const refs = [...read(page).matchAll(/(?:src|href)="\.?\/?((?!https?:|#|data:)[^"$?`]+)"/g)].map((m) => m[1]);
    assert.ok(refs.length > 3);
    for (const r of refs) assert.ok(fs.existsSync(path.join(root, r)), `${page}: ${r}`);
  }
});
