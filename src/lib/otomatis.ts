// Menyatukan isi backup, login Google, dan unggahan ke Drive.
import { bacaProduk, bacaToko, perluCadangan, simpanToko, type Db } from './data';
import { kumpulkan } from './cadangan';
import { GalatDrive, unggahBackup, type SebabGagal } from './drive';
import { ambilFoto } from './foto';
import { denganToken } from './google';
import { kunciHari } from './hitung';

export const PESAN_GAGAL: Record<SebabGagal, string> = {
  jaringan: 'Belum terkirim karena internet terputus. Dicoba lagi saat aplikasi dibuka.',
  masuk: 'Google meminta masuk lagi. Putuskan, lalu sambungkan ulang.',
  izin: 'Izin Google Drive belum dicentang. Sambungkan lagi dan centang izinnya.',
  penuh: 'Google Drive penuh. Kosongkan sebagian, lalu coba lagi.',
  api: 'Backup Google Drive belum aktif untuk aplikasi ini. Pakai backup file dulu.',
  play: 'HP ini tidak mendukung login Google. Pakai backup file.',
  lain: 'Google Drive menolak backup. Coba lagi nanti.',
};
export const sebabGagal = (e: unknown): SebabGagal => (e instanceof GalatDrive ? e.sebab : 'lain');

export async function teksBackup(db: Db, kini: number) {
  const toko = await bacaToko(db);
  const foto = await ambilFoto([...(await bacaProduk(db)).map((p) => p.foto), toko.logo, toko.qris]);
  return JSON.stringify({ ...(await kumpulkan(db, kini)), foto });
}

async function kirim(db: Db, paksa: boolean) {
  const toko = await bacaToko(db), kini = Date.now();
  if (!toko.drive || (!paksa && !(await perluCadangan(db, toko, kini)))) return false;
  const perangkat = toko.perangkat || `${kini.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  // Ditandai tertunda lebih dulu, supaya tetap dicoba lagi bila aplikasi ditutup di tengah jalan.
  await simpanToko(db, { perangkat, driveTunda: 'jaringan' });
  try {
    const teks = await teksBackup(db, kini);
    await denganToken((token) => unggahBackup(token, { teks, tanggal: kunciHari(kini), perangkat, toko: toko.nama }));
    await simpanToko(db, { driveTerakhir: String(kini), driveTunda: '' });
  } catch (e) {
    await simpanToko(db, { driveTunda: sebabGagal(e) });
  }
  return true;
}
// Bergiliran, supaya dua unggahan tidak membuat file kembar. Hasil: apakah ada yang dicoba.
let antrean: Promise<unknown> = Promise.resolve();
export function cadangkanKeDrive(db: Db, paksa: boolean) {
  const giliran = antrean.then(() => kirim(db, paksa));
  antrean = giliran.catch(() => undefined);
  return giliran;
}
