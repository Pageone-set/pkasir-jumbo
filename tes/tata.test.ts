import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lebarKartu, lebarPanel, modeSamping } from '../src/lib/tata.ts';

const kolom = (l: number, t: number, tepi = { left: 0, right: 0 }) => {
  const k = lebarKartu(l, t, tepi), isi = l - tepi.left - tepi.right - 32 - (modeSamping(l, t) ? 108 + lebarPanel(l, t) : 0);
  const n = Math.floor((isi + 12) / (k + 12));
  assert.ok(k * n + 12 * (n - 1) <= isi); // tidak boleh meluber
  return n;
};
test('jumlah kolom menu mengikuti ukuran layar', () => {
  assert.equal(kolom(320, 640), 2); assert.equal(kolom(390, 800), 2); assert.equal(kolom(430, 932), 2);
  assert.equal(kolom(800, 360, { left: 32, right: 0 }), 2); assert.equal(kolom(892, 412), 3); assert.equal(kolom(800, 360), 3); assert.equal(kolom(640, 360), 2);
  assert.equal(kolom(800, 1280), 4); assert.equal(kolom(1280, 800), 4); assert.equal(kolom(600, 960), 3);
});
test('layar terbagi yang sempit tetap memakai susunan portrait', () => {
  assert.equal(modeSamping(500, 400), false); assert.equal(modeSamping(390, 800), false); assert.equal(modeSamping(640, 360), true);
});
