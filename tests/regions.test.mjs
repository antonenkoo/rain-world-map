import test from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts, slugcats, maps } from './helpers.mjs';

const { regionForSlugcat } = loadScripts(['regionForSlugcat'], 'js/regions.js');

test('any region link opens a region the slugcat really has', () => {
  for (const region of new Set(maps.map((m) => m.region)))
    for (const [slug, s] of Object.entries(slugcats)) {
      const got = regionForSlugcat(s, region);
      assert.ok(got in s.regions, `${slug}/${region} -> ${got}`);
      if (region in s.regions) assert.equal(got, region);
    }
});

test('timeline variants are matched to each other', () => {
  const go = (slug, r) => regionForSlugcat(slugcats[slug], r);
  assert.equal(go('spear', 'MS'), 'DM');
  assert.equal(go('artificer', 'MS'), 'LM');
  assert.equal(go('inv', 'MS'), 'SL');
  assert.equal(go('rivulet', 'SS'), 'RM');
  assert.equal(go('saint', 'DS'), 'UG');
  assert.equal(go('saint', 'LC'), 'CL');
});
