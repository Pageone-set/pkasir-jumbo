// Teks nota dan laporan untuk kertas 58 mm: 32 huruf per baris.
import { jam, ribu, tanggal, type Penjualan } from './hitung.ts';
import type { Ringkas, Shift, Toko } from './data.ts';

const LEBAR = 32;
const GARIS = '-'.repeat(LEBAR);

const bungkus = (s: string) => {
  const hasil: string[] = [];
  let baris = '';
  for (let kata of s.trim().split(/\s+/)) {
    while (kata.length > LEBAR) {
      if (baris) hasil.push(baris);
      baris = '';
      hasil.push(kata.slice(0, LEBAR));
      kata = kata.slice(LEBAR);
    }
    const calon = `${baris} ${kata}`.trim();
    if (calon.length > LEBAR) {
      hasil.push(baris);
      baris = kata;
    } else baris = calon;
  }
  if (baris) hasil.push(baris);
  return hasil;
};
const tengah = (s: string) => bungkus(s).map((b) => ' '.repeat(Math.floor((LEBAR - b.length) / 2)) + b);
const kiriKanan = (kiri: string, kanan: string) => {
  const k = kiri.slice(0, LEBAR - kanan.length - 1);
  return k + ' '.repeat(LEBAR - k.length - kanan.length) + kanan;
};
const kepala = (toko: Toko) => [...tengah(toko.nama.toUpperCase()), ...tengah(toko.alamat)];

export const teksNota = (toko: Toko, j: Penjualan) =>
  [
    ...kepala(toko),
    GARIS,
    kiriKanan(`${tanggal(j.waktu)} ${jam(j.waktu)}`, `No. ${String(j.id).padStart(4, '0')}`),
    GARIS,
    ...j.item.flatMap((i) => [...bungkus(i.nama), kiriKanan(`  ${i.jumlah} x ${ribu(i.harga)}`, ribu(i.jumlah * i.harga))]),
    GARIS,
    kiriKanan('TOTAL', ribu(j.total)),
    ...(j.cara === 'qris'
      ? [kiriKanan('QRIS', ribu(j.total))]
      : [kiriKanan('Tunai', ribu(j.uang)), kiriKanan('Kembali', ribu(j.uang - j.total))]),
    GARIS,
    ...tengah(toko.pesan),
  ].join('\n');

export const teksLaporan = (toko: Toko, r: Ringkas, hari: number, kini: number, shift: Shift[] = []) =>
  [
    ...kepala(toko),
    ...tengah(hari === 1 ? 'LAPORAN HARIAN' : `LAPORAN ${hari} HARI`),
    ...tengah(tanggal(kini)),
    GARIS,
    kiriKanan('Terjual', `${r.gelas} gelas`),
    kiriKanan('Tunai', ribu(r.tunai)),
    kiriKanan('QRIS', ribu(r.qris)),
    kiriKanan('UANG MASUK', ribu(r.total)),
    GARIS,
    kiriKanan('Pengeluaran', ribu(r.biaya)),
    kiriKanan('Kira-kira untung', ribu(r.untung)),
    GARIS,
    ...r.per.map((p) => kiriKanan(p.nama, String(p.n))),
    ...(r.cup === null ? [] : [GARIS, kiriKanan('Cup dibawa', ribu(r.cup)), kiriKanan('Cup sisa', ribu(r.sisa ?? 0))]),
    ...(shift.length ? [GARIS, 'SHIFT', ...shift.flatMap((s) => [kiriKanan(s.nama, ribu(s.total)), kiriKanan('  Modal awal', ribu(s.modal)), ...(s.selisih === null ? [] : [kiriKanan('  Selisih tunai', ribu(s.selisih))])])] : []),
    ...(r.modalAwal ? [GARIS, kiriKanan('Modal awal', ribu(r.modalAwal)), kiriKanan('Tunai seharusnya', ribu(r.laci))] : []),
    ...(r.selisihUang === null ? [] : [GARIS, kiriKanan('Selisih tunai', ribu(r.selisihUang))]),
    ...(r.selisihCup === null ? [] : [kiriKanan('Selisih cup', ribu(r.selisihCup))]),
  ].join('\n');
