import test from 'node:test';
import assert from 'node:assert/strict';
import { read, slugcats, loadScripts } from './helpers.mjs';

const { RouteFinder: R } = loadScripts(['RouteFinder'], 'js/route.js');
const load = (s) => { const index = JSON.parse(read(`data/index/${s}.json`)); return { index, g: R.buildGraph(index), id: (n) => index.rooms.findIndex((r) => r[0] === n) }; };
const worlds = Object.fromEntries(Object.keys(slugcats).map((s) => [s, load(s)]));
const names = (w, r) => [...r.rooms].map((i) => w.index.rooms[i][0]);

test('every shelter is reachable and every step of a route is a real link', () => {
  for (const [slug, w] of Object.entries(worlds)) {
    const links = new Set(w.index.edges.flatMap(([a, b]) => [`${a}>${b}`, `${b}>${a}`]));
    const start = w.id(slugcats[slug].startingRoom);
    assert.ok(start >= 0, `${slug} start room`);
    for (let to = 0; to < w.index.rooms.length; to += 41) {
      const r = R.findRoute(w.g, start, to, 'short');
      if (!r) continue;
      assert.equal(r.rooms[0], start); assert.equal(r.rooms.at(-1), to);
      for (let i = 1; i < r.rooms.length; i++) assert.ok(links.has(`${r.rooms[i - 1]}>${r.rooms[i]}`), `${slug} ${names(w, r)}`);
    }
  }
});

test('the way out of the first room is the known one', () => {
  const w = worlds.white;
  assert.deepEqual(names(w, R.findRoute(w.g, w.id('SU_C04'), w.id('SU_S01'), 'short')), ['SU_C04', 'SU_A41', 'SU_A43', 'SU_A22', 'SU_S01']);
});

test('the safe route is never more dangerous than the short one', () => {
  for (const [slug, w] of Object.entries(worlds)) {
    const total = (r) => r.rooms.slice(1, -1).reduce((x, i) => x + w.g.danger[i], 0);
    const n = w.index.rooms.length;
    for (let i = 0; i < 60; i++) {
      const [a, b] = [(i * 37) % n, (i * 101 + 13) % n], s = R.findRoute(w.g, a, b, 'short'), q = R.findRoute(w.g, a, b, 'safe');
      assert.equal(!s, !q);
      if (s) assert.ok(total(q) <= total(s) && q.length >= s.length - 1, `${slug} ${a} ${b}`);
    }
  }
});

test('a blocked passage is avoided, and Rubicon has no way back', () => {
  const w = worlds.white, from = w.id('SU_C04');
  const block = (a, b) => new Set([`${w.id(a)}>${w.id(b)}`]);
  assert.equal(R.findRoute(w.g, from, w.id('SU_S01'), 'short', block('SU_A43', 'SU_A22')), null, 'the only way out');
  const detour = R.findRoute(w.g, from, w.id('SU_A25'), 'short', block('SU_A23', 'SU_A25'));
  assert.deepEqual(names(w, detour).slice(-3), ['SU_A23', 'SU_A24', 'SU_A25']);
  const s = worlds.saint;
  assert.equal(R.findRoute(s.g, s.index.rooms.findIndex((x) => x[1] === 'HR'), s.id('SU_S01'), 'short'), null);
});

test('gate karma depends on the side you come from, also where the map symbol is swapped or the region renamed', () => {
  const karma = (slug, gate, region) => { const ix = worlds[slug].index; return R.gateKarma(ix, ix.rooms.findIndex((r) => r[0] === gate && r[1] === region)); };
  assert.equal(karma('white', 'GATE_SU_HI', 'SU'), '3');
  assert.equal(karma('white', 'GATE_SU_HI', 'HI'), '2');
  assert.equal(karma('white', 'GATE_LF_SU', 'SU'), '5');
  assert.equal(karma('white', 'GATE_DS_SB', 'DS'), '4');
  assert.equal(karma('white', 'GATE_DS_SB', 'SB'), '1');
  for (const [slug, w] of Object.entries(worlds)) w.index.rooms.forEach((r, i) => { if (r[0].startsWith('GATE_')) assert.ok(R.gateKarma(w.index, i), `${slug} ${r[0]} from ${r[1]}`); });
});

test('the nearest gate is another gate, not the one you stand in', () => {
  const w = worlds.white, at = w.id('GATE_SU_HI'), gates = w.index.rooms.flatMap((r, i) => (r[6].includes('gate') ? [i] : []));
  assert.notEqual(w.index.rooms[R.nearest(w.g, at, gates, 'short')][0], 'GATE_SU_HI');
});
