import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { root, read, slugcats, loadScripts } from './helpers.mjs';

const names = ['icon_by_name', 'standard_placed_object_icons', 'token_icons', 'pearl_icons', 'mechanical_placed_object_icons', 'decorative_placed_object_icons'];
const { Items, ...tables } = loadScripts(['Items', ...names], 'global.js', 'js/i18n.js', 'js/items.js');
const layers = JSON.parse(read('data/layers.json'));

test('each object kind sits in exactly one layer and has a name', () => {
  const all = Object.values(layers).flatMap((l) => l.objects);
  assert.equal(new Set(all).size, all.length);
  for (const kind of all) assert.ok(Items.ITEMS[kind], kind);
});

test('everything in the index has a layer, an icon file, and a real room', () => {
  const all = new Set(Object.values(layers).flatMap((l) => l.objects)), icons = new Set(fs.readdirSync(path.join(root, 'resources/icons')));
  for (const slug of Object.keys(slugcats)) {
    const ix = JSON.parse(read(`data/index/${slug}.json`));
    for (const it of ix.items) {
      assert.ok(all.has(it[0]), it[0]); assert.ok(ix.rooms[it[1]]);
      const i = Items.iconFor(it[0], it[4], tables);
      assert.ok(i !== '72_unknown' && icons.has(i + '.png'), `${it[0]} ${it[4]} -> ${i}`);
    }
  }
});
