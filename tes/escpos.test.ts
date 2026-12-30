import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hurufDasar, keEscpos } from '../src/lib/escpos.ts';
import { teksNota } from '../src/lib/nota.ts';
import { TOKO_AWAL } from '../src/lib/data.ts';

test('huruf selain ASCII diganti tanpa mengubah panjang', () => {
  assert.equal(hurufDasar('Café – ‘Té’ × 2'), "Cafe - 'Te' x 2");
  for (const s of ['Es 🧊 Teh', 'é—•', 'biasa']) { assert.equal(hurufDasar(s).length, s.length); assert.match(hurufDasar(s), /^[ -~]*$/); }
});

test('nota menjadi ESC/POS yang muat 32 huruf', () => {
  const toko = { ...TOKO_AWAL, nama: 'Es Teh Jumbo Bu Sri Pasar Lama Sekali', alamat: 'Jl. Melati 2' };
  const teks = teksNota(toko, { id: 7, waktu: Date.UTC(2026, 11, 30, 5), total: 14000, cara: 'tunai', uang: 20000, batal: 0, item: [{ produkId: 1, nama: 'Es Teh 🧊', harga: 7000, jumlah: 2 }] } as unknown as Parameters<typeof teksNota>[1]);
  const b = [...keEscpos(teks, toko.nama)];
  assert.deepEqual(b.slice(0, 5), [0x1b, 0x40, 0x1b, 0x21, 0x18]); assert.deepEqual(b.slice(-3), [0x1b, 0x64, 4]);
  // Membaca kembali: mode tiap baris dan teksnya.
  const baris: [number, string][] = []; let mode = 0, isi = '';
  for (let i = 2; i < b.length - 6; i++) {
    if (b[i] === 0x1b) { assert.equal(b[i + 1], 0x21); mode = b[i + 2]; i += 2; } else if (b[i] === 10) { baris.push([mode, isi]); isi = ''; } else { assert.ok(b[i] >= 32 && b[i] <= 126); isi += String.fromCharCode(b[i]); }
  }
  assert.ok(baris.every(([, t]) => t.length <= 32));
  assert.deepEqual(baris.filter(([m]) => m === 0x18).map(([, t]) => t.trim()), ['ES TEH JUMBO BU SRI PASAR LAMA', 'SEKALI']);
  assert.deepEqual(baris.filter(([m]) => m === 8).map(([, t]) => t.replace(/ +/, ' ')), ['TOTAL 14.000']);
});
