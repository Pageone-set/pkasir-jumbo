import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import * as D from '../src/lib/data.ts';
import { angka, awalRentang, pecahan, ribu, rp, type Penjualan } from '../src/lib/hitung.ts';
import { teksLaporan, teksNota } from '../src/lib/nota.ts';

function buka(): D.Db {
  const s = new DatabaseSync(':memory:');
  return {
    async execAsync(q) { s.exec(q); },
    async runAsync(q, v) { const r = s.prepare(q).run(...v); return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) }; },
    async getAllAsync<T>(q: string, v: (string | number | null)[]) { return s.prepare(q).all(...v).map((b) => ({ ...b })) as T[]; },
    async getFirstAsync<T>(q: string, v: (string | number | null)[]) { const b = s.prepare(q).get(...v); return (b ? { ...b } : null) as T | null; },
    async withTransactionAsync(f) { s.exec('BEGIN'); try { await f(); s.exec('COMMIT'); } catch (e) { s.exec('ROLLBACK'); throw e; } },
  };
}
const KINI = new Date(2026, 11, 30, 16, 23).getTime();
const HARI = 86_400_000;
async function siap() { const db = buka(); await D.siapkan(db); return { db, produk: await D.bacaProduk(db) }; }

test('format dan pecahan uang', () => {
  assert.equal(rp(1234567), 'Rp1.234.567'); assert.equal(rp(-1000), '-Rp1.000'); assert.equal(ribu(0), '0'); assert.equal(ribu(999), '999');
  assert.equal(angka('Rp12.500'), 12500); assert.equal(angka(''), 0);
  assert.deepEqual(pecahan(3000), [5000, 10000, 20000, 50000, 100000]);
  assert.deepEqual(pecahan(20000), [50000, 100000]);
  assert.ok(pecahan(103000).every((n) => n > 103000));
});

test('siapkan aman dijalankan berulang', async () => {
  const { db } = await siap(); await D.siapkan(db);
  assert.equal((await D.bacaProduk(db)).length, 6);
});

test('ringkasan: tunai, qris, untung, laci, dan cup', async () => {
  const { db, produk } = await siap();
  await D.simpanCup(db, KINI, 100);
  const a = await D.catatPenjualan(db, produk, { 1: 2, 2: 1 }, 'tunai', 20000, KINI);
  await D.catatPenjualan(db, produk, { 6: 1 }, 'qris', 6000, KINI);
  await D.catatPengeluaran(db, 'Es batu', 4000, KINI);
  let r = await D.ringkas(db, 1, KINI);
  assert.deepEqual([r.total, r.tunai, r.qris, r.gelas, r.biaya, r.untung, r.laci, r.sisa], [17000, 11000, 6000, 4, 4000, 6300, 7000, 96]);
  await D.aturBatal(db, a, true); r = await D.ringkas(db, 1, KINI);
  assert.deepEqual([r.total, r.tunai, r.gelas, r.sisa], [6000, 0, 1, 99]);
  await D.aturBatal(db, a, false); assert.equal((await D.ringkas(db, 1, KINI)).total, 17000);
});

test('rentang hari memakai tengah malam setempat', async () => {
  const { db, produk } = await siap(), awal = awalRentang(1, KINI);
  for (const t of [awal, awal - 1, KINI - 6 * HARI, KINI - 7 * HARI]) await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 3000, t);
  assert.equal((await D.ringkas(db, 1, KINI)).total, 3000);
  assert.equal((await D.ringkas(db, 7, KINI)).total, 9000);
  assert.equal((await D.ringkas(db, 30, KINI)).total, 12000);
  assert.equal((await D.daftarPenjualan(db, awal)).length, 1);
});

test('harga baru tidak mengubah catatan lama; produk terhapus tetap ada di riwayat', async () => {
  const { db, produk } = await siap();
  const id = await D.catatPenjualan(db, produk, { 1: 2 }, 'tunai', 6000, KINI);
  await D.simpanProduk(db, 1, { nama: 'Es Teh', harga: 4000, modal: 1500, foto: '', habis: 0 }); await D.hapusProduk(db, 1);
  const j = await D.bacaPenjualan(db, id);
  assert.deepEqual([j?.total, j?.item[0].nama, j?.item[0].harga], [6000, 'Es Teh Jumbo', 3000]);
  assert.equal((await D.bacaProduk(db)).some((p) => p.id === 1), false);
});

test('penjualan tidak sah ditolak utuh', async () => {
  const { db, produk } = await siap();
  await assert.rejects(D.catatPenjualan(db, produk, {}, 'tunai', 0, KINI));
  await assert.rejects(D.catatPenjualan(db, produk, { 1: 2 }, 'tunai', 5000, KINI));
  await assert.rejects(D.catatPenjualan(db, produk.map((p) => ({ ...p, habis: 1 })), { 1: 1 }, 'tunai', 5000, KINI));
  assert.equal((await D.ringkas(db, 1, KINI)).ada, false);
});

test('tutup jualan dan cup tidak saling menimpa', async () => {
  const { db } = await siap();
  await D.simpanCup(db, KINI, 50); await D.simpanTutup(db, KINI, -1000, null); await D.simpanCup(db, KINI, 80);
  const r = await D.ringkas(db, 1, KINI);
  assert.deepEqual([r.cup, r.selisihUang, r.selisihCup], [80, -1000, null]);
});

test('nota dan laporan paling lebar 32 huruf', async () => {
  const { db, produk } = await siap();
  await D.simpanToko(db, { nama: 'Es Teh Jumbo Paling Segar Sekali', alamat: 'Jalan Raya Melati Nomor 123 Depan SDN 2 Kota ' + 'x'.repeat(40) });
  const toko = await D.bacaToko(db), id = await D.catatPenjualan(db, produk, { 1: 2, 2: 1 }, 'tunai', 20000, KINI);
  const nota = teksNota(toko, (await D.bacaPenjualan(db, id)) as Penjualan);
  assert.ok(nota.split('\n').every((b) => b.length <= 32)); assert.match(nota, /Kembali +9\.000/); assert.match(nota, /Terima kasih!/);
  assert.ok(teksLaporan(toko, await D.ringkas(db, 1, KINI), 1, KINI).split('\n').every((b) => b.length <= 32));
});
