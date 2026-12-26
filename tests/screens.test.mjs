import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { root, read, slugcats, loadScripts } from './helpers.mjs';

const { Screens } = loadScripts(['Screens'], 'js/screens.js');
const meta = JSON.parse(read('data/screens.json'));

test('fingerprints match their list, and every room is on some map', () => {
  assert.equal(fs.statSync(path.join(root, 'data/screens.bin')).size, meta.length * 14 * 8 * 6);
  const rooms = new Set(Object.keys(slugcats).flatMap((s) => JSON.parse(read(`data/index/${s}.json`)).rooms.map((r) => r[0])));
  for (const [name] of meta) assert.ok(rooms.has(name), name);
  const covered = new Set(meta.map((m) => m[0]));
  assert.deepEqual([...rooms].filter((n) => !covered.has(n)), []);
});

// Made-up scenes of random blocks: no game pictures in the repo.
function scene(seed, w = 683, h = 384) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, g = new Uint8Array(w * h).fill(40);
  for (let n = 0; n < 60; n++) { const x = rnd() * w | 0, y = rnd() * h | 0, bw = 10 + rnd() * 120 | 0, bh = 8 + rnd() * 70 | 0, v = rnd() * 255 | 0; for (let j = y; j < Math.min(h, y + bh); j++) for (let i = x; i < Math.min(w, x + bw); i++) g[j * w + i] = v; }
  return g;
}
test('finds a scene from the whole picture, a brighter one and a cut-out', () => {
  const n = 40, data = new Int8Array(n * 672), list = [];
  for (let i = 0; i < n; i++) { const f = Screens.fingerprint(scene(i + 1), 683, 384), top = Math.max(...f.map(Math.abs)); f.forEach((v, k) => { data[i * 672 + k] = Math.round(v / top * 120); }); list.push(['R' + i, 0, 0]); }
  const energy = Screens.energyOf(data), best = (g, w, h) => Screens.findScreen(g, w, h, data, energy, list, 3)[0].room;
  const g = scene(8);
  assert.equal(best(g, 683, 384), 'R7');
  assert.equal(best(g.map((v) => 60 + v / 2), 683, 384), 'R7');
  const w = 546, h = 307, cut = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cut[y * w + x] = g[(y + 30) * 683 + x + 90];
  assert.equal(best(cut, w, h), 'R7');
  const W = 683, H = 512, bars = new Uint8Array(W * H);
  bars.set(g, 64 * W);
  assert.equal(best(bars, W, H), 'R7');
  for (const [bw, bh] of [[1, 1], [300, 200], [100, 683], [683, 60]]) assert.deepEqual([...Screens.findScreen(new Uint8Array(bw * bh).fill(90), bw, bh, data, energy, list, 3)], [], `${bw}x${bh}`);
});
