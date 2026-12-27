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

test('every redirect goes to the expected region', () => {
  const expected = {
    yellow: 'CL>SH DM>MS HR>SB LC>UW LM>SL RM>SS UG>DS',
    white: 'CL>SH DM>MS HR>SB LC>UW LM>SL RM>SS UG>DS',
    red: 'CL>SH DM>MS HR>SB LC>UW LM>SL OE>SB RM>SS UG>DS',
    gourmand: 'CL>SH DM>MS HR>SB LC>UW LM>SL RM>SS UG>DS',
    artificer: 'CL>SH DM>LM HR>SB MS>LM OE>SB RM>SS SL>LM UG>DS',
    rivulet: 'CL>SH DM>MS HR>SB LC>UW LM>SL OE>SB SS>RM UG>DS',
    spear: 'CL>SH HR>SB LC>UW MS>DM OE>SB RM>SS SL>LM UG>DS',
    saint: 'DM>MS DS>UG LC>CL LM>SL OE>SB RM>CL SH>CL SS>CL UW>CL',
    inv: 'CL>SH DM>SL HR>SB LC>UW LM>SL MS>SL OE>SB RM>SS UG>DS',
  };
  const all = [...new Set(maps.map((m) => m.region))].sort();
  for (const [slug, s] of Object.entries(slugcats)) {
    const got = all.filter((r) => !(r in s.regions)).map((r) => `${r}>${regionForSlugcat(s, r)}`).join(' ');
    assert.equal(got, expected[slug], slug);
  }
});

test('hand-typed links: lower case works, nonsense opens the start region', () => {
  assert.equal(regionForSlugcat(slugcats.white, 'hi'), 'HI');
  assert.equal(regionForSlugcat(slugcats.white, 'zzz'), slugcats.white.startingRegion);
  assert.equal(regionForSlugcat(slugcats.white, null), slugcats.white.startingRegion);
});
