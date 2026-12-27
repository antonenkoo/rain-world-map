// Network check: every region of every slugcat can be loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts, maps, pool } from './helpers.mjs';

const { slugcat_url } = loadScripts(['slugcat_url'], 'js/sources.js');

test('all 127 region files load and have rooms', { timeout: 90_000 }, async () => {
  const get = async (slug, region) => {
    const r = await fetch(`${slugcat_url[slug]}/${region.toLowerCase()}/region.json`);
    assert.equal(r.status, 200, `${slug}/${region}`);
    return r.json();
  };
  await pool(maps, 10, async ({ slug, region }) => {
    const d = await get(slug, region);
    const rooms = d.copyingrooms ? await get(d.copyingrooms, region) : d;
    assert.ok(rooms.room_features.length > 0, `${slug}/${region}`);
    assert.ok(Array.isArray(d.placedobject_features), `${slug}/${region}`);
  });
});
