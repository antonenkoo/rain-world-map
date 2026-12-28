import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read, slugcats, loadScripts } from './helpers.mjs';

const { Lang, Items, IndexText } = loadScripts(['Lang', 'Items', 'IndexText'], 'js/i18n.js', 'js/items.js', 'js/index-ru.js');
const cyrillic = /[а-яё]/i;

test('every region has a Russian name, and no name is left over', () => {
  const names = new Set(Object.values(slugcats).flatMap((s) => Object.values(s.regions)));
  assert.deepEqual([...names].filter((n) => !cyrillic.test(Lang.REGIONS[n] || '')), []);
  assert.deepEqual(Object.keys(Lang.REGIONS).filter((n) => !names.has(n)), []);
  assert.deepEqual(Object.keys(slugcats).filter((s) => !Lang.SLUGCATS[s]), []);
});

test('items, creatures and layers are named in both languages', () => {
  for (const [kind, [ru, ruNote, en, enNote]] of Object.entries(Items.ITEMS)) {
    assert.match(ru, cyrillic, kind); assert.ok(en && !cyrillic.test(en + enNote), kind); assert.equal(!!ruNote, !!enNote, kind);
  }
  for (const [kind, [ru, en]] of Object.entries(Items.CREATURES)) { assert.match(ru, cyrillic, kind); assert.ok(en && !cyrillic.test(en), kind); }
  for (const slug of Object.keys(slugcats)) for (const c of JSON.parse(read(`data/index/${slug}.json`)).creatures) for (const k of c[3]) assert.match(Items.creatureNames(k)[0], cyrillic, k);
  for (const [k, l] of Object.entries(JSON.parse(read('data/layers.json')))) { assert.match(l.label, cyrillic, k); assert.ok(l.en && !cyrillic.test(l.en), k); }
});

test('every text of the index page has a Russian version', () => {
  const body = read('index.html').split('<body>')[1].replace(/<script>[^]*?<\/script>/g, '');
  const texts = new Set([...body.matchAll(/>([^<]+)</g)].map((m) => IndexText.clean(m[1])).filter((t) => /[a-z]|\d,\d/i.test(t)));
  // room names, region codes, pearl ids, people and the title of the game
  const same = /^([A-Z]{2}(_\w+)?|GATE_\w+|[a-z]{2}(_\w+)?|misc2?|broadcastMisc|pebblespearl \(\d\)|\w+_stomach|spearmasterpearl|EN|GitHub|Henpemaz|Dual|lis|Videocult|Leaflet|Rain World:?|Downpour)$/;
  assert.deepEqual([...texts].filter((t) => !IndexText.RU[t] && !same.test(t)), []);
  assert.deepEqual(Object.keys(IndexText.RU).filter((t) => !texts.has(t)), []);
});

test('every Russian text of the map page has an English version', () => {
  const body = read('map.html').split('<body>')[1];
  for (const [tag] of body.matchAll(/<[a-z][^>]*>[^<]*/g)) {
    const [, attrs, text] = tag.match(/<([^>]*)>([^]*)/);
    if (cyrillic.test(text)) assert.match(attrs, /data-en="[^"]+"/, tag);
    for (const [, name, value] of attrs.matchAll(/ (title|placeholder|aria-label)="([^"]*)"/g)) if (cyrillic.test(value)) assert.ok(attrs.includes(`data-en-${name}="`), tag);
  }
});

test('the language is the saved one, else the one of the browser', () => {
  const langOf = (saved, languages) => { const c = vm.createContext({ localStorage: { getItem: () => saved }, navigator: { languages } }); vm.runInContext(read('js/i18n.js'), c); return c.Lang.lang; };
  assert.equal(langOf(null, ['ru-RU']), 'ru'); assert.equal(langOf(null, ['en-US', 'uk']), 'ru'); assert.equal(langOf(null, ['en-US']), 'en'); assert.equal(langOf('en', ['ru']), 'en'); assert.equal(langOf('x', ['de']), 'en');
  assert.deepEqual([1, 2, 5, 11, 21, 22, 112].map((n) => Lang.plural(n, 'a', 'b', 'c')).join(''), 'abccabc');
});
