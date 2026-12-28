import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { root, read, loadScripts, slugcats, maps } from './helpers.mjs';

// GitHub Pages is case-sensitive, a Mac disk is not.
const existsExact = (p) => p.split('/').every((part, i, all) => { const dir = path.join(root, ...all.slice(0, i)); return fs.existsSync(dir) && fs.readdirSync(dir).includes(part); });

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
    for (const r of refs) assert.ok(existsExact(r), `${page}: ${r}`);
  }
});

test('map page scripts parse and load in the order they depend on each other', () => {
  const order = [...read('map.html').matchAll(/<script src="\.\/([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(order, ['global.js', 'leaflet/leaflet.js', 'beziero.js', 'js/i18n.js', 'js/sources.js', 'js/regions.js', 'js/items.js', 'js/route.js', 'js/save.js', 'js/map.js', 'js/assistant.js', 'js/rooms.js', 'js/live.js', 'js/mobile.js', 'js/world.js']);
  for (const f of order) new vm.Script(read(f), { filename: f });
});
