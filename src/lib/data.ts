// Semua akses database. Uang disimpan sebagai bilangan bulat rupiah.
import {
  awalRentang, isiKeranjang, kunciHari, totalItem, WARNA,
  type Cara, type Item, type Keranjang, type Penjualan, type Produk,
} from './hitung.ts';

export type Nilai = string | number | null;
// Bagian expo-sqlite yang dipakai; di pengujian diganti node:sqlite.
export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, nilai: Nilai[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, nilai: Nilai[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, nilai: Nilai[]): Promise<T | null>;
  withTransactionAsync(tugas: () => Promise<void>): Promise<void>;
}

export interface Toko {
  nama: string; alamat: string; pesan: string; logo: string; qris: string;
  shift: string; // '1' bila dipakai
  backup: string; // waktu backup file terakhir dibuat (milidetik)
  drive: string; // email akun Google yang tersambung
  driveTerakhir: string; // waktu unggahan terakhir yang berhasil
  driveTunda: string; // '1' bila ada backup yang belum terkirim
  perangkat: string; // pembeda bila satu akun dipakai di beberapa HP
  printer: string; // alamat Bluetooth
  printerNama: string;
  cetakOtomatis: string; // '1' bila nota dicetak setiap selesai bayar
}
export const TOKO_AWAL: Toko = { nama: '', alamat: '', pesan: 'Terima kasih!', logo: '', qris: '', shift: '', backup: '', drive: '', driveTerakhir: '', driveTunda: '', perangkat: '', printer: '', printerNama: '', cetakOtomatis: '' };

export interface Shift {
  id: number; nama: string; mulai: number; selesai: number | null; modal: number; selisih: number | null;
  total: number; tunai: number; gelas: number; biaya: number; laci: number;
}

export interface Pengeluaran { id: number; waktu: number; ket: string; jumlah: number }
export interface Ringkas {
  ada: boolean; total: number; qris: number; tunai: number; gelas: number; biaya: number; untung: number;
  modalAwal: number; laci: number; cup: number | null; sisa: number | null; selisihUang: number | null; selisihCup: number | null;
  per: { nama: string; n: number }[];
}

const PRODUK_AWAL: [string, number, number][] = [
  ['Es Teh Jumbo', 3000, 1200], ['Teh Lemon', 5000, 1800], ['Teh Susu', 5000, 2200],
  ['Teh Leci', 5000, 2000], ['Teh Hijau', 5000, 1800], ['Es Cokelat', 6000, 2500],
];

// Tambahkan versi baru di akhir daftar; jangan mengubah yang sudah dirilis.
const MIGRASI = [
  async (db: Db) => {
    await db.execAsync(`
      CREATE TABLE produk (
        id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, harga INTEGER NOT NULL CHECK (harga > 0),
        modal INTEGER NOT NULL DEFAULT 0, warna TEXT NOT NULL, foto TEXT NOT NULL DEFAULT '',
        habis INTEGER NOT NULL DEFAULT 0, dihapus INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE penjualan (
        id INTEGER PRIMARY KEY AUTOINCREMENT, waktu INTEGER NOT NULL, total INTEGER NOT NULL,
        cara TEXT NOT NULL CHECK (cara IN ('tunai', 'qris')), uang INTEGER NOT NULL, batal INTEGER NOT NULL DEFAULT 0,
        CHECK (uang >= total));
      CREATE INDEX penjualan_waktu ON penjualan (waktu);
      CREATE TABLE penjualan_item (
        penjualan_id INTEGER NOT NULL REFERENCES penjualan (id), produk_id INTEGER NOT NULL, nama TEXT NOT NULL,
        harga INTEGER NOT NULL, modal INTEGER NOT NULL, jumlah INTEGER NOT NULL CHECK (jumlah > 0));
      CREATE INDEX item_penjualan ON penjualan_item (penjualan_id);
      CREATE TABLE pengeluaran (id INTEGER PRIMARY KEY AUTOINCREMENT, waktu INTEGER NOT NULL, ket TEXT NOT NULL, jumlah INTEGER NOT NULL CHECK (jumlah > 0));
      CREATE INDEX pengeluaran_waktu ON pengeluaran (waktu);
      CREATE TABLE hari (tanggal TEXT PRIMARY KEY, cup INTEGER, selisih_uang INTEGER, selisih_cup INTEGER);
      CREATE TABLE pengaturan (kunci TEXT PRIMARY KEY, nilai TEXT NOT NULL);`);
    for (const [i, [nama, harga, modal]] of PRODUK_AWAL.entries())
      await db.runAsync('INSERT INTO produk (nama, harga, modal, warna) VALUES (?, ?, ?, ?)', [nama, harga, modal, WARNA[i]]);
  },
  (db: Db) => db.execAsync(`
      ALTER TABLE hari ADD COLUMN modal_awal INTEGER NOT NULL DEFAULT 0;
      CREATE TABLE shift (
        id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, mulai INTEGER NOT NULL, selesai INTEGER,
        modal INTEGER NOT NULL DEFAULT 0, selisih INTEGER);
      CREATE UNIQUE INDEX satu_shift_buka ON shift (selesai IS NULL) WHERE selesai IS NULL;
      ALTER TABLE penjualan ADD COLUMN shift_id INTEGER REFERENCES shift (id);
      ALTER TABLE pengeluaran ADD COLUMN shift_id INTEGER REFERENCES shift (id);
      CREATE INDEX penjualan_shift ON penjualan (shift_id);
      CREATE INDEX pengeluaran_shift ON pengeluaran (shift_id);`),
];

export async function siapkan(db: Db) {
  await db.execAsync('PRAGMA foreign_keys = ON');
  const versi = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []))?.user_version ?? 0;
  for (let i = versi; i < MIGRASI.length; i++)
    await db.withTransactionAsync(async () => {
      await MIGRASI[i](db);
      await db.execAsync(`PRAGMA user_version = ${i + 1}`);
    });
}

/* ---------- Toko ---------- */
export async function bacaToko(db: Db): Promise<Toko> {
  const baris = await db.getAllAsync<{ kunci: string; nilai: string }>('SELECT kunci, nilai FROM pengaturan', []);
  return { ...TOKO_AWAL, ...Object.fromEntries(baris.map((b) => [b.kunci, b.nilai])) };
}
export const simpanToko = (db: Db, isi: Partial<Toko>) =>
  db.withTransactionAsync(async () => {
    for (const [k, v] of Object.entries(isi))
      await db.runAsync('INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?) ON CONFLICT (kunci) DO UPDATE SET nilai = excluded.nilai', [k, v]);
  });

/* ---------- Produk ---------- */
export const bacaProduk = (db: Db) =>
  db.getAllAsync<Produk>('SELECT id, nama, harga, modal, warna, foto, habis FROM produk WHERE dihapus = 0 ORDER BY id', []);

export async function simpanProduk(db: Db, id: number | null, p: Pick<Produk, 'nama' | 'harga' | 'modal' | 'foto' | 'habis'>) {
  if (id !== null)
    return void (await db.runAsync('UPDATE produk SET nama = ?, harga = ?, modal = ?, foto = ?, habis = ? WHERE id = ?', [p.nama, p.harga, p.modal, p.foto, p.habis, id]));
  const n = (await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) n FROM produk', []))?.n ?? 0;
  await db.runAsync('INSERT INTO produk (nama, harga, modal, foto, habis, warna) VALUES (?, ?, ?, ?, ?, ?)', [p.nama, p.harga, p.modal, p.foto, p.habis, WARNA[n % WARNA.length]]);
}
export const hapusProduk = (db: Db, id: number) => db.runAsync("UPDATE produk SET dihapus = 1, foto = '' WHERE id = ?", [id]);

/* ---------- Shift ---------- */
const SHIFT_BUKA = '(SELECT id FROM shift WHERE selesai IS NULL)';
const SHIFT = `SELECT s.*, s.modal + s.tunai - s.biaya laci FROM (SELECT s.*,
  (SELECT COALESCE(SUM(total), 0) FROM penjualan WHERE shift_id = s.id AND batal = 0) total,
  (SELECT COALESCE(SUM(total), 0) FROM penjualan WHERE shift_id = s.id AND batal = 0 AND cara = 'tunai') tunai,
  (SELECT COALESCE(SUM(i.jumlah), 0) FROM penjualan_item i JOIN penjualan p ON p.id = i.penjualan_id WHERE p.shift_id = s.id AND p.batal = 0) gelas,
  (SELECT COALESCE(SUM(jumlah), 0) FROM pengeluaran WHERE shift_id = s.id) biaya FROM shift s) s`;
export const shiftBuka = (db: Db) => db.getFirstAsync<Shift>(`${SHIFT} WHERE s.selesai IS NULL`, []);
export const daftarShift = (db: Db, sejak: number) =>
  db.getAllAsync<Shift>(`${SHIFT} WHERE s.selesai IS NULL OR s.selesai >= ? ORDER BY s.mulai DESC`, [sejak]);
export const bukaShift = (db: Db, nama: string, modal: number, waktu: number) =>
  db.runAsync('INSERT INTO shift (nama, mulai, modal) VALUES (?, ?, ?)', [nama, waktu, modal]);
export const tutupShift = (db: Db, id: number, selisih: number, waktu: number) =>
  db.runAsync('UPDATE shift SET selesai = ?, selisih = ? WHERE id = ? AND selesai IS NULL', [waktu, selisih, id]);

/* ---------- Penjualan ---------- */
export async function catatPenjualan(db: Db, produk: Produk[], keranjang: Keranjang, cara: Cara, uang: number, waktu: number) {
  const item = isiKeranjang(produk, keranjang);
  if (!item.length) throw new Error('Keranjang kosong');
  const total = totalItem(item);
  let id = 0;
  await db.withTransactionAsync(async () => {
    id = (await db.runAsync('INSERT INTO penjualan (waktu, total, cara, uang, shift_id) VALUES (?, ?, ?, ?, ' + SHIFT_BUKA + ')', [waktu, total, cara, uang])).lastInsertRowId;
    for (const i of item)
      await db.runAsync('INSERT INTO penjualan_item (penjualan_id, produk_id, nama, harga, modal, jumlah) VALUES (?, ?, ?, ?, ?, ?)', [id, i.produkId, i.nama, i.harga, i.modal, i.jumlah]);
  });
  return id;
}
export const aturBatal = (db: Db, id: number, batal: boolean) => db.runAsync('UPDATE penjualan SET batal = ? WHERE id = ?', [batal ? 1 : 0, id]);

const ITEM = 'SELECT penjualan_id penjualanId, produk_id produkId, nama, harga, modal, jumlah FROM penjualan_item';
export async function bacaPenjualan(db: Db, id: number): Promise<Penjualan | null> {
  const j = await db.getFirstAsync<Omit<Penjualan, 'item'>>('SELECT * FROM penjualan WHERE id = ?', [id]);
  return j && { ...j, item: await db.getAllAsync<Item>(`${ITEM} WHERE penjualan_id = ? ORDER BY rowid`, [id]) };
}
export async function daftarPenjualan(db: Db, sejak: number, batas = 200): Promise<Penjualan[]> {
  const pilih = 'FROM penjualan WHERE waktu >= ? ORDER BY waktu DESC, id DESC LIMIT ?';
  const jual = await db.getAllAsync<Omit<Penjualan, 'item'>>(`SELECT * ${pilih}`, [sejak, batas]);
  const item = await db.getAllAsync<Item & { penjualanId: number }>(`${ITEM} WHERE penjualan_id IN (SELECT id ${pilih}) ORDER BY rowid`, [sejak, batas]);
  const per = new Map<number, Item[]>();
  for (const i of item) per.set(i.penjualanId, [...(per.get(i.penjualanId) ?? []), i]);
  return jual.map((j) => ({ ...j, item: per.get(j.id) ?? [] }));
}

// Perlu bila ada yang tertunda, atau ada catatan baru yang belum tercadangkan hari ini.
export async function perluCadangan(db: Db, toko: Toko, kini: number) {
  if (!toko.drive) return false;
  if (toko.driveTunda) return true;
  const terakhir = Number(toko.driveTerakhir);
  if (terakhir && kunciHari(terakhir) === kunciHari(kini)) return false;
  return Boolean(await db.getFirstAsync('SELECT 1 FROM penjualan WHERE waktu > ? UNION ALL SELECT 1 FROM pengeluaran WHERE waktu > ? LIMIT 1', [terakhir, terakhir]));
}

/* ---------- Pengeluaran dan harian ---------- */
export const catatPengeluaran = (db: Db, ket: string, jumlah: number, waktu: number) =>
  db.runAsync(`INSERT INTO pengeluaran (waktu, ket, jumlah, shift_id) VALUES (?, ?, ?, ${SHIFT_BUKA})`, [waktu, ket, jumlah]);
export const hapusPengeluaran = (db: Db, id: number) => db.runAsync('DELETE FROM pengeluaran WHERE id = ?', [id]);
export const daftarPengeluaran = (db: Db, sejak: number) =>
  db.getAllAsync<Pengeluaran>('SELECT * FROM pengeluaran WHERE waktu >= ? ORDER BY waktu DESC LIMIT 200', [sejak]);
export const simpanCup = (db: Db, waktu: number, cup: number | null) =>
  db.runAsync('INSERT INTO hari (tanggal, cup) VALUES (?, ?) ON CONFLICT (tanggal) DO UPDATE SET cup = excluded.cup', [kunciHari(waktu), cup]);
export const simpanModalAwal = (db: Db, waktu: number, modal: number) =>
  db.runAsync('INSERT INTO hari (tanggal, modal_awal) VALUES (?, ?) ON CONFLICT (tanggal) DO UPDATE SET modal_awal = excluded.modal_awal', [kunciHari(waktu), modal]);
export const simpanSelisihCup = (db: Db, waktu: number, cup: number) =>
  db.runAsync('INSERT INTO hari (tanggal, selisih_cup) VALUES (?, ?) ON CONFLICT (tanggal) DO UPDATE SET selisih_cup = excluded.selisih_cup', [kunciHari(waktu), cup]);
export const simpanTutup = (db: Db, waktu: number, uang: number, cup: number | null) =>
  db.runAsync(
    'INSERT INTO hari (tanggal, selisih_uang, selisih_cup) VALUES (?, ?, ?) ON CONFLICT (tanggal) DO UPDATE SET selisih_uang = excluded.selisih_uang, selisih_cup = excluded.selisih_cup',
    [kunciHari(waktu), uang, cup],
  );

export async function ringkas(db: Db, hari: number, kini: number): Promise<Ringkas> {
  const sejak = awalRentang(hari, kini);
  const jual = await db.getFirstAsync<{ ada: number; total: number; qris: number }>(
    `SELECT COUNT(*) ada, COALESCE(SUM(CASE WHEN batal = 0 THEN total END), 0) total,
     COALESCE(SUM(CASE WHEN batal = 0 AND cara = 'qris' THEN total END), 0) qris FROM penjualan WHERE waktu >= ?`, [sejak]);
  const per = await db.getAllAsync<{ nama: string; n: number; modal: number }>(
    `SELECT i.nama nama, SUM(i.jumlah) n, SUM(i.jumlah * i.modal) modal FROM penjualan_item i
     JOIN penjualan p ON p.id = i.penjualan_id WHERE p.batal = 0 AND p.waktu >= ? GROUP BY i.nama ORDER BY n DESC, i.nama`, [sejak]);
  const keluar = await db.getFirstAsync<{ ada: number; biaya: number }>('SELECT COUNT(*) ada, COALESCE(SUM(jumlah), 0) biaya FROM pengeluaran WHERE waktu >= ?', [sejak]);
  const h = hari === 1
    ? await db.getFirstAsync<{ modal_awal: number; cup: number | null; selisih_uang: number | null; selisih_cup: number | null }>('SELECT * FROM hari WHERE tanggal = ?', [kunciHari(kini)])
    : null;
  const total = jual?.total ?? 0, qris = jual?.qris ?? 0, biaya = keluar?.biaya ?? 0, tunai = total - qris;
  const gelas = per.reduce((a, p) => a + p.n, 0), modal = per.reduce((a, p) => a + p.modal, 0), cup = h?.cup ?? null, modalAwal = h?.modal_awal ?? 0;
  return {
    ada: Boolean(jual?.ada || keluar?.ada), total, qris, tunai, gelas, biaya, untung: total - modal - biaya, modalAwal, laci: modalAwal + tunai - biaya,
    cup, sisa: cup === null ? null : cup - gelas, selisihUang: h?.selisih_uang ?? null, selisihCup: h?.selisih_cup ?? null,
    per: per.map(({ nama, n }) => ({ nama, n })),
  };
}

export interface Harian { tanggal: string; total: number; biaya: number }
export async function perHari(db: Db, sejak: number): Promise<Harian[]> {
  const hasil = new Map<string, Harian>();
  const tambah = (waktu: number, total: number, biaya: number) => {
    const tanggal = kunciHari(waktu), h = hasil.get(tanggal) ?? { tanggal, total: 0, biaya: 0 };
    hasil.set(tanggal, { tanggal, total: h.total + total, biaya: h.biaya + biaya });
  };
  for (const j of await db.getAllAsync<{ waktu: number; total: number }>('SELECT waktu, total FROM penjualan WHERE batal = 0 AND waktu >= ?', [sejak])) tambah(j.waktu, j.total, 0);
  for (const k of await db.getAllAsync<{ waktu: number; jumlah: number }>('SELECT waktu, jumlah FROM pengeluaran WHERE waktu >= ?', [sejak])) tambah(k.waktu, 0, k.jumlah);
  return [...hasil.values()].sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
}
