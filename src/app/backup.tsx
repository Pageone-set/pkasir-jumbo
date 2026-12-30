import { router } from 'expo-router';
import { useState } from 'react';
import { bacaProduk, simpanToko } from '../lib/data';
import { bagikanTeks, pilihTeks } from '../lib/berkas';
import { baca, CadanganSalah, kumpulkan, pulihkan, type Cadangan } from '../lib/cadangan';
import { ambilFoto, tulisFoto } from '../lib/foto';
import { jam, kunciHari, tanggal } from '../lib/hitung';
import { useKasir } from '../lib/keadaan';
import { CloudUpload, Download } from '../ikon';
import { Ket, Layar, Lembar, Pesan, T, Tombol } from '../ui';

const waktu = (t: number) => `${tanggal(t)} ${jam(t)}`;

export default function Backup() {
  const { db, toko, aturKeranjang, segarkan } = useKasir();
  const [sibuk, aturSibuk] = useState(false), [gagal, aturGagal] = useState(''), [calon, aturCalon] = useState<Cadangan | null>(null);
  const baru = toko.nama === '';

  const jalankan = async (tugas: () => Promise<void>, pesan: string) => {
    aturGagal(''); aturSibuk(true);
    try { await tugas(); } catch (e) { aturGagal(e instanceof CadanganSalah ? e.message : pesan); }
    aturSibuk(false);
  };
  const buat = () => jalankan(async () => {
    const kini = Date.now();
    const foto = await ambilFoto([...(await bacaProduk(db)).map((p) => p.foto), toko.logo, toko.qris]);
    await bagikanTeks(JSON.stringify({ ...(await kumpulkan(db, kini)), foto }), `Backup-PageIce-${kunciHari(kini)}.json`);
    await simpanToko(db, { backup: String(kini) });
    await segarkan();
  }, 'Backup belum dibuat. Coba lagi.');
  const pilih = () => jalankan(async () => {
    const teks = await pilihTeks();
    if (teks !== null) aturCalon(baca(teks));
  }, 'File tidak bisa dibuka. Coba unduh filenya ke HP dulu.');
  const ganti = () => jalankan(async () => {
    if (!calon) return;
    aturCalon(null);
    await tulisFoto(calon.foto);
    await pulihkan(db, calon);
    aturKeranjang({});
    await segarkan();
    router.replace('/');
  }, 'Data belum dipulihkan. Data lama tetap aman.');

  return (
    <Layar judul={baru ? 'Pulihkan data' : 'Backup'} kembali bawah={<>
      {!baru && <Tombol mati={sibuk} Ikon={CloudUpload} teks="Buat backup" onPress={buat} />}
      <Tombol mati={sibuk} jenis={baru ? 'utama' : 'garis'} Ikon={Download} teks="Pilih file backup" onPress={pilih} />
    </>}>
      {gagal ? <Pesan>{gagal}</Pesan> : null}
      {!baru && <>
        <T gaya="subjudul">{toko.backup ? `Terakhir dibuat ${waktu(Number(toko.backup))}` : 'Belum pernah backup'}</T>
        <T>Setelah menekan Buat backup, pilih Google Drive. Pastikan filenya muncul di Drive.</T>
        <Ket>Buat backup setiap selesai jualan. Isinya semua penjualan, produk, dan foto, jadi simpan di Drive milikmu sendiri.</Ket>
      </>}
      <Ket>Kalau ganti HP, pasang aplikasi ini lalu pilih file backup terakhir dari Google Drive.</Ket>
      <Lembar buka={calon !== null} tutup={() => aturCalon(null)} judul="Pulihkan data?">
        {calon && <T>Backup {waktu(calon.dibuat)} berisi {calon.tabel.penjualan.length} penjualan dan {calon.tabel.produk.filter((p) => !p.dihapus).length} produk.</T>}
        {!baru && <Pesan>Semua data di HP ini akan diganti dan tidak bisa dikembalikan.</Pesan>}
        <Tombol teks="Pulihkan" onPress={ganti} /><Tombol jenis="garis" teks="Batal" onPress={() => aturCalon(null)} />
      </Lembar>
    </Layar>
  );
}
