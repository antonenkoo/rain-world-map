// The map of all regions: every region has a place and a picture, and nothing overlaps.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { read, root, slugcats, maps } from './helpers.mjs';

const world = JSON.parse(read('data/world.json'));
const index = (slug) => JSON.parse(read(`data/index/${slug}.json`));

test('every region of every slugcat is on the map of all regions', () => {
  for (const [slug, s] of Object.entries(slugcats)) assert.deepEqual(Object.keys(world[slug]).sort(), Object.keys(s.regions).sort(), slug);
});

test('the pictures exist and none is left over', () => {
  const used = new Set(maps.map(({ slug, region }) => world[slug][region].image + '.webp'));
  assert.deepEqual(fs.readdirSync(path.join(root, 'data/world')).sort(), [...used].sort());
});

test('regions do not overlap, the pictures cover the rooms', () => {
  for (const slug of Object.keys(slugcats)) {
    const boxes = Object.entries(world[slug]).map(([r, { at, box }]) => [r, box[0] + at[0], box[1] + at[1], box[2] + at[0], box[3] + at[1]]);
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) assert.ok(a[1] >= b[3] || b[1] >= a[3] || a[2] >= b[4] || b[2] >= a[4], `${slug}: ${a[0]} over ${b[0]}`);
    for (const [name, r, x1, y1, x2, y2, tags] of index(slug).rooms) {
      if (!tags.includes('gate') && !tags.includes('shelter')) continue;
      const b = world[slug][r].box, near = 400;
      assert.ok(x1 >= b[0] - near && y1 >= b[1] - near && x2 <= b[2] + near && y2 <= b[3] + near, `${slug} ${name}`);
    }
  }
});
