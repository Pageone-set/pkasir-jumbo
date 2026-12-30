// Isi file backup: semua tabel dan foto dalam satu JSON.
import type { Db, Nilai } from './data.ts';

type Baris = Record<string, Nilai>;
export interface Cadangan {
  aplikasi: 'pkasir-jumbo';
  versi: number; // PRAGMA user_version saat backup dibuat
  dibuat: number;
  tabel: Record<string, Baris[]>;
  foto: Record<string, string>; // nama file -> base64
}

// Urutan mengikuti relasi: induk dulu. Penghapusan memakai urutan terbalik.
const TABEL = ['produk', 'shift', 'penjualan', 'penjualan_item', 'pengeluaran', 'hari', 'pengaturan'];
// Milik HP ini, bukan milik data toko: tidak ikut berpindah saat memulihkan backup.
const LOKAL = ['drive', 'driveTerakhir', 'driveTunda', 'perangkat', 'printer', 'printerNama', 'cetakOtomatis'];
const versiDb = async (db: Db) => (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []))?.user_version ?? 0;

export async function kumpulkan(db: Db, dibuat: number): Promise<Omit<Cadangan, 'foto'>> {
  const tabel: Cadangan['tabel'] = {};
  for (const t of TABEL) tabel[t] = await db.getAllAsync<Baris>(`SELECT * FROM ${t}`, []);
  tabel.pengaturan = tabel.pengaturan.filter((p) => !LOKAL.includes(String(p.kunci)));
  return { aplikasi: 'pkasir-jumbo', versi: await versiDb(db), dibuat, tabel };
}

export class CadanganSalah extends Error {}

const objek = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
export function baca(teks: string): Cadangan {
  let c: unknown;
  try { c = JSON.parse(teks); } catch { throw new CadanganSalah('Ini bukan file backup PageIce.'); }
  if (!objek(c) || c.aplikasi !== 'pkasir-jumbo' || typeof c.versi !== 'number' || typeof c.dibuat !== 'number' || !objek(c.tabel) || !objek(c.foto))
    throw new CadanganSalah('Ini bukan file backup PageIce.');
  if (!['produk', 'penjualan', 'penjualan_item', 'pengaturan'].every((t) => Array.isArray((c.tabel as Record<string, unknown>)[t])))
    throw new CadanganSalah('File backup tidak lengkap.');
  // Nama foto dipakai sebagai nama file, jadi tidak boleh berisi jalur folder.
  if (!Object.entries(c.foto).every(([n, isi]) => /^[\w-]+\.jpg$/.test(n) && typeof isi === 'string')) throw new CadanganSalah('Foto di file backup rusak.');
  return c as unknown as Cadangan;
}

// Mengganti seluruh isi database. Bila satu baris saja gagal, data lama tetap utuh.
export async function pulihkan(db: Db, c: Cadangan) {
  if (c.versi > (await versiDb(db))) throw new CadanganSalah('Backup ini dari aplikasi yang lebih baru. Perbarui aplikasi dulu.');
  await db.withTransactionAsync(async () => {
    for (const t of [...TABEL].reverse()) await db.runAsync(`DELETE FROM ${t}${t === 'pengaturan' ? ` WHERE kunci NOT IN (${LOKAL.map(() => '?').join(', ')})` : ''}`, t === 'pengaturan' ? LOKAL : []);
    for (const t of TABEL) {
      // Hanya kolom yang dikenal database; nama kolom dari file tidak dipercaya.
      const kolom = (await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`, [])).map((k) => k.name);
      for (const baris of c.tabel[t] ?? []) {
        if (t === 'pengaturan' && LOKAL.includes(String(baris.kunci))) continue;
        const ada = kolom.filter((k) => Object.hasOwn(baris, k));
        await db.runAsync(`INSERT INTO ${t} (${ada.join(', ')}) VALUES (${ada.map(() => '?').join(', ')})`, ada.map((k) => baris[k]));
      }
    }
  });
}
