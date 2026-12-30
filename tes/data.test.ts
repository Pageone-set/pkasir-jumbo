import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import * as D from '../src/lib/data.ts';
import { angka, awalRentang, cariProduk, pecahan, ribu, rp, type Penjualan } from '../src/lib/hitung.ts';
import { baca, CadanganSalah, kumpulkan, pulihkan } from '../src/lib/cadangan.ts';
import { htmlLaporan, htmlNota } from '../src/lib/pdf.ts';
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

test('cari menu: huruf besar, spasi, dan urutan kata tidak berpengaruh', async () => {
  const { produk } = await siap(), cari = (k: string) => cariProduk(produk, k).map((p) => p.nama);
  assert.deepEqual(cari('LEMON'), ['Teh Lemon']);
  assert.deepEqual(cari('  jumbo  teh '), ['Es Teh Jumbo']);
  assert.equal(cari('  ').length, 6);
  assert.deepEqual(cari('kopi'), []);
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

test('modal awal masuk ke uang laci, bukan ke untung', async () => {
  const { db, produk } = await siap();
  const tanpa = await D.ringkas(db, 1, KINI);
  await D.simpanModalAwal(db, KINI, 50000); await D.simpanCup(db, KINI, 100);
  await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 5000, KINI);
  const r = await D.ringkas(db, 1, KINI);
  assert.deepEqual([tanpa.modalAwal, r.modalAwal, r.laci, r.total, r.untung, r.cup], [0, 50000, 53000, 3000, 1800, 100]);
});

test('shift: penjualan dan pengeluaran masuk ke shift yang sedang buka', async () => {
  const { db, produk } = await siap();
  await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 3000, KINI);
  await D.bukaShift(db, 'Sri', 50000, KINI);
  await assert.rejects(async () => { await D.bukaShift(db, 'Budi', 0, KINI); }, 'hanya satu shift boleh buka');
  await D.catatPenjualan(db, produk, { 2: 2 }, 'tunai', 10000, KINI);
  await D.catatPenjualan(db, produk, { 6: 1 }, 'qris', 6000, KINI);
  const salah = await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 3000, KINI);
  await D.aturBatal(db, salah, true);
  await D.catatPengeluaran(db, 'Es batu', 4000, KINI);
  const s = (await D.shiftBuka(db))!;
  assert.deepEqual([s.nama, s.total, s.tunai, s.gelas, s.biaya, s.laci], ['Sri', 16000, 10000, 3, 4000, 56000]);
  await D.tutupShift(db, s.id, -1000, KINI + 1);
  assert.equal(await D.shiftBuka(db), null);
  await D.bukaShift(db, 'Budi', 20000, KINI + 2);
  assert.deepEqual((await D.daftarShift(db, awalRentang(1, KINI))).map((x) => [x.nama, x.total, x.selisih]), [['Budi', 0, null], ['Sri', 16000, -1000]]);
  assert.equal((await D.ringkas(db, 1, KINI)).total, 19000);
});

test('data versi 1 naik ke versi 2 tanpa kehilangan catatan', async () => {
  const { db, produk } = await siap();
  await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 3000, KINI); await D.simpanCup(db, KINI, 70);
  await db.execAsync(`DROP INDEX penjualan_shift; DROP INDEX pengeluaran_shift; ALTER TABLE penjualan DROP COLUMN shift_id; ALTER TABLE pengeluaran DROP COLUMN shift_id;
    DROP TABLE shift; ALTER TABLE hari DROP COLUMN modal_awal; PRAGMA user_version = 1`);
  await D.siapkan(db);
  const r = await D.ringkas(db, 1, KINI);
  assert.deepEqual([r.total, r.cup, r.modalAwal], [3000, 70, 0]);
  await D.bukaShift(db, 'Sri', 0, KINI);
});

test('rekap per hari', async () => {
  const { db, produk } = await siap();
  for (const t of [KINI, KINI, KINI - HARI]) await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 3000, t);
  await D.catatPengeluaran(db, 'Es', 1000, KINI);
  assert.deepEqual(await D.perHari(db, awalRentang(7, KINI)), [{ tanggal: '2026-12-29', total: 3000, biaya: 0 }, { tanggal: '2026-12-30', total: 6000, biaya: 1000 }]);
});

test('backup lalu pulihkan di HP lain menghasilkan data yang sama', async () => {
  const { db, produk } = await siap();
  await D.simpanToko(db, { nama: "Es Teh 'Esemmu'", drive: 'lama@contoh.id', perangkat: 'hp-lama' }); await D.bukaShift(db, 'Sri', 50000, KINI);
  await D.catatPenjualan(db, produk, { 1: 2 }, 'tunai', 10000, KINI); await D.catatPengeluaran(db, 'Es', 1000, KINI); await D.simpanCup(db, KINI, 90);
  const file = JSON.stringify({ ...(await kumpulkan(db, KINI)), foto: { '123.jpg': 'AAAA' } });
  const lain = (await siap()).db; await D.simpanToko(lain, { nama: 'Lama', drive: 'baru@contoh.id', perangkat: 'hp-baru' });
  await pulihkan(lain, baca(file));
  const tanpaAturan = async (d: D.Db) => ({ ...(await kumpulkan(d, KINI)).tabel, pengaturan: null });
  assert.deepEqual(await tanpaAturan(lain), await tanpaAturan(db));
  const hasil = await D.bacaToko(lain); assert.deepEqual([hasil.drive, hasil.perangkat], ['baru@contoh.id', 'hp-baru']);
  assert.equal((await D.bacaToko(lain)).nama, "Es Teh 'Esemmu'");
  assert.equal(await D.catatPenjualan(lain, produk, { 1: 1 }, 'tunai', 3000, KINI), 2);
});

test('backup rusak ditolak dan data lama tetap utuh', async () => {
  const { db, produk } = await siap(); await D.simpanToko(db, { nama: 'Asli' }); await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 3000, KINI);
  const c = { ...(await kumpulkan(db, KINI)), foto: {} };
  for (const x of ['bukan json', '[]', '{}', JSON.stringify({ ...c, aplikasi: 'lain' }), JSON.stringify({ ...c, tabel: {} }), JSON.stringify({ ...c, foto: { '../../x.jpg': 'A' } })])
    assert.throws(() => baca(x), CadanganSalah);
  await assert.rejects(pulihkan(db, { ...c, versi: 99 }), CadanganSalah);
  await assert.rejects(pulihkan(db, { ...c, tabel: { ...c.tabel, produk: [{ id: 1, nama: null }] } }));
  assert.equal((await D.bacaToko(db)).nama, 'Asli'); assert.equal((await D.ringkas(db, 1, KINI)).total, 3000);
});

test('PDF memuat angka yang benar dan aman dari kode HTML', async () => {
  const { db, produk } = await siap();
  await D.simpanToko(db, { nama: '<b>Toko</b> & Co' }); await D.bukaShift(db, '<i>Sri</i>', 50000, KINI);
  const id = await D.catatPenjualan(db, produk, { 1: 2 }, 'tunai', 10000, KINI); await D.catatPengeluaran(db, '<script>x</script>', 1000, KINI);
  const toko = await D.bacaToko(db), dari = awalRentang(7, KINI), shift = await D.daftarShift(db, dari);
  const h = htmlLaporan({ toko, logo: '', r: await D.ringkas(db, 7, KINI), hari: 7, dari, kini: KINI, shift, harian: await D.perHari(db, dari), keluar: await D.daftarPengeluaran(db, dari) });
  assert.match(h, /Uang masuk<b>Rp6\.000/); assert.match(h, /Kira-kira untung<b>Rp2\.600/); assert.match(h, /30\/12\/2026<\/td><td>Rp6\.000/);
  const n = htmlNota(toko, '', (await D.bacaPenjualan(db, id))!); assert.match(n, /Kembali<\/td><td>Rp4\.000/);
  for (const x of [h, n]) assert.doesNotMatch(x, /<script|<i>Sri|<b>Toko/);
  assert.ok(teksLaporan(toko, await D.ringkas(db, 1, KINI), 1, KINI, shift).split('\n').every((b) => b.length <= 32));
});

test('backup otomatis hanya bila tersambung dan ada yang baru', async () => {
  const { db, produk } = await siap(), cek = async (kini = KINI) => D.perluCadangan(db, await D.bacaToko(db), kini);
  await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 3000, KINI);
  assert.equal(await cek(), false);
  await D.simpanToko(db, { drive: 'a@contoh.id' }); assert.equal(await cek(), true);
  await D.simpanToko(db, { driveTerakhir: String(KINI + 1) }); assert.equal(await cek(KINI + 2), false);
  assert.equal(await cek(KINI + HARI), false);
  await D.catatPenjualan(db, produk, { 1: 1 }, 'tunai', 3000, KINI + 5); assert.equal(await cek(KINI + 6), false); assert.equal(await cek(KINI + HARI), true);
  await D.simpanToko(db, { driveTunda: '1' }); assert.equal(await cek(KINI + 6), true);
});
