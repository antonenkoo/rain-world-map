import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { read, slugcats, loadScripts } from './helpers.mjs';

const { Lang } = loadScripts(['Lang'], 'js/i18n.js');

test('every room with a camera has an origin for the live position', () => {
  const origins = JSON.parse(read('data/origins.json')), missing = new Set();
  for (const s of Object.keys(slugcats)) for (const r of JSON.parse(read(`data/index/${s}.json`)).rooms) if (!origins[r[0]]) missing.add(r[0]);
  assert.deepEqual([...missing].filter((n) => !n.startsWith('OffScreenDen')), []);
  for (const [name, o] of Object.entries(origins)) assert.ok(o.length === 2 && o.every(Number.isInteger), name);
});

test('origins put a point from the game on its place on the map', () => {
  // Pearls: position in the room from the game's settings files, position on the map from the index.
  const origins = JSON.parse(read('data/origins.json')), { rooms, items } = JSON.parse(read('data/index/white.json'));
  for (const [name, x, y] of [['HI_B08', 1511, 182], ['SL_I01', 2550, 2105]]) {
    const i = rooms.findIndex((r) => r[0] === name), r = rooms[i], [dx, dy] = origins[name];
    const at = [r[2] + dx + x, r[5] + dy + y];
    assert.ok(items.some((it) => it[1] === i && /Pearl/.test(it[0]) && Math.abs(it[2] - at[0]) <= 3 && Math.abs(it[3] - at[1]) <= 3), `${name} ${at}`);
  }
});

// Runs js/live.js with a stand-in page; `answer` is what the game says.
function page(answer) {
  const s = { polls: 0, said: [], asked: [], on: false, timers: [], originsReady: null };
  const button = { classList: { toggle() {}, remove() {} } };
  const marker = { remove() { s.on = false; }, setLatLng(p) { s.at = p; return { addTo() { s.on = true; } }; } };
  const context = vm.createContext({
    document: { getElementById: () => button, hidden: false }, L: { marker: () => marker, divIcon() {} }, map: {}, loadedRegion: 'SU',
    slugcats: { white: { regions: { SU: 'Outskirts', HI: 'Industrial' } } }, AbortController, clearTimeout() {}, Lang,
    setTimeout: (f, ms) => { if (ms === 500) s.timers.push(f); }, console,
    fetch: async (url) => {
      if (url.includes('origins')) { if (s.originsReady) await s.originsReady; return { json: async () => ({ SU_C04: [10, 20], HI_A01: [0, 0] }) }; }
      s.polls++; const a = answer(); if (a instanceof Error) throw a; return { json: async () => a };
    },
    window: { Assistant: { say: (t) => s.said.push(t), here: (slug, room) => { s.asked.push(slug); return room === 'SU_C04' ? ['SU_C04', 'SU', 100, 0, 500, 900] : room === 'HI_A01' ? ['HI_A01', 'HI', 0, 0, 1, 1] : null; } } },
  });
  vm.runInContext(read('js/live.js'), context);
  return Object.assign(s, { click: () => button.onclick(), settle: () => new Promise((r) => setImmediate(r)) });
}

test('live position: dot, another region, hostile and lost signal', async () => {
  let a = { playing: true, slugcat: 'White', room: 'SU_C04', x: 5, y: 7 };
  const p = page(() => a), next = async (v) => { a = v; p.timers.shift()(); await p.settle(); };
  await p.click(); await p.settle();
  assert.deepEqual([p.on, ...p.at], [true, 927, 115]);
  assert.equal(p.asked[0], null, 'switching on forgets the last room, so the map goes to the player');
  await next({ playing: true, slugcat: 'White', room: 'HI_A01', x: 1, y: 1 });
  assert.equal(p.on, false); assert.match(p.said.at(-1), /HI_A01.*Industrial/);
  const asked = p.asked.length;
  await next({ playing: true, slugcat: 'constructor', room: 'SU_C04', x: 1, y: 1 });
  assert.equal(p.asked.length, asked); assert.match(p.said.at(-1), /карты нет/);
  await next(new Error('refused'));
  assert.match(p.said.at(-1), /не отвечает.*разреши/);
});

test('live position: fast clicks leave one polling loop', async () => {
  const p = page(() => ({ playing: false }));
  let ready; p.originsReady = new Promise((r) => { ready = r; });
  p.click(); p.click(); p.click(); ready(); await p.settle(); await p.settle();
  assert.equal(p.polls, 1);
});

test('here() before the map data is loaded and after a failed load', () => {
  const code = read('js/assistant.js').match(/let lastRoom = null;\n    function here[\s\S]*?\n    }\n/)[0];
  const context = vm.createContext({ slug: null, world: null, difficulty: 'white', failedAt: 0, retries: 0, onRegion() { context.retries++; } });
  vm.runInContext(code, context);
  assert.equal(context.here(null), null);
  assert.equal(context.here('white', 'SU_C04'), null); assert.equal(context.retries, 0);
  context.failedAt = 1;
  assert.equal(context.here('white', 'SU_C04'), null); assert.equal(context.retries, 1);
});
