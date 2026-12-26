import test from 'node:test';
import assert from 'node:assert/strict';
import { read, slugcats } from './helpers.mjs';

test('every room with a camera has an origin for the live position', () => {
  const origins = JSON.parse(read('data/origins.json')), missing = new Set();
  for (const s of Object.keys(slugcats)) for (const r of JSON.parse(read(`data/index/${s}.json`)).rooms) if (!origins[r[0]]) missing.add(r[0]);
  assert.deepEqual([...missing].filter((n) => !n.startsWith('OffScreenDen')), []);
  for (const [name, o] of Object.entries(origins)) assert.ok(o.length === 2 && o.every(Number.isInteger), name);
});
