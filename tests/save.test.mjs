import test from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers.mjs';

const { SaveFile } = loadScripts(['SaveFile'], 'js/save.js');
// A made-up save with the same structure as a real one.
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const state = (slug, den, cycle) => `SAVE STATE<progDivB>SAV STATE NUMBER<svB>${slug}<svA>SEED<svB>1<svA>DENPOS<svB>${den}<svA>LASTVDENPOS<svB>XX_S99<svA>CYCLENUM<svB>${cycle}<svA>DEATHPERSISTENTSAVEDATA<svB>KARMA<dpB>3<dpA>KARMACAP<dpB>6<dpA>GHOSTS<dpB>SB:2,CC:1<dpA>UNLOCKEDGATES<dpB>GATE_SU_HI<dpC>GATE_HI_CC<dpA><svA><progDivA>`;
const misc = 'MISCPROG<progDivB>SHELTERLIST<mpdB>SU<mpdB>SU_S01<mpdC>SU_S04<mpdC><mpdA>LEVELTOKENS<mpdB>SU,HI<mpdA>SANDBOXTOKENS<mpdB>Hazer<mpdA><progDivA>';
const file = (keys, values) => `<A><Keys z:Id="5">${keys.map((k) => `<anyType z:Id="6">${k}</anyType>`).join('')}</Keys><Values>${values.map((v) => `<anyType>${esc(v)}</anyType>`).join('')}</Values></A>`;

test('reads the live save and not the backup next to it', () => {
  const s = SaveFile.parseSave(file(['save__Backup', 'save'], [state('White', 'SU_S01', 1), misc + state('White', 'SB_S07', 50) + state('Red', 'SI_S04', 81)]));
  assert.equal(s.slugcats.white.den, 'SB_S07');
  assert.equal(s.slugcats.white.cycle, 50);
  assert.equal(s.slugcats.red.den, 'SI_S04');
  assert.equal([s.slugcats.white.karma, s.slugcats.white.karmaCap].join(), '4,7');
  assert.equal(s.slugcats.white.echoes.join(), 'SB', 'an echo only seen once is not collected');
  assert.equal(s.slugcats.white.gates.join(), 'GATE_SU_HI,GATE_HI_CC');
  assert.equal(s.shelters.join(), 'SU_S01,SU_S04');
  assert.equal(s.tokens.GoldToken.join(), 'SU,HI');
});

test('unknown slugcats are skipped and a wrong file is refused', () => {
  assert.equal(Object.keys(SaveFile.parseSave(file(['save'], [state('Watcher', 'WORA_S03', 5)])).slugcats).length, 0);
  assert.throws(() => SaveFile.parseSave('hello'), /no Rain World save/);
});

test('an empty value before the save does not shift the list', () => {
  const t = file(['save__Backup', 'save'], ['', state('White', 'SB_S07', 50)]).replace('<anyType></anyType>', '<anyType z:Id="9" />');
  assert.equal(SaveFile.parseSave(t).slugcats.white.den, 'SB_S07');
});
