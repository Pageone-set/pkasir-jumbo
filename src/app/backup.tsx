import { router } from 'expo-router';
import { useState } from 'react';
import { simpanToko } from '../lib/data';
import { bagikanTeks, pilihTeks } from '../lib/berkas';
import { baca, CadanganSalah, pulihkan, type Cadangan } from '../lib/cadangan';
import { daftarBackup, GalatDrive, unduhBackup, type FileDrive, type SebabGagal } from '../lib/drive';
import { tulisFoto } from '../lib/foto';
import { denganToken, keluar, masuk } from '../lib/google';
import { jam, kunciHari, tanggal } from '../lib/hitung';
import { useKasir } from '../lib/keadaan';
import { PESAN_GAGAL, teksBackup } from '../lib/otomatis';
import { ChevronRight, CloudUpload, Download, FileText } from '../ikon';
import { Baris, Daftar, KebijakanPrivasi, Ket, Layar, Lembar, Pesan, T, Tombol, W } from '../ui';

const waktu = (t: number) => `${tanggal(t)} ${jam(t)}`;

export default function Backup() {
  const { db, toko, aturKeranjang, segarkan, cadangkan } = useKasir();
  const [sibuk, aturSibuk] = useState(''), [gagal, aturGagal] = useState('');
  const [file, aturFile] = useState<FileDrive[] | null>(null), [calon, aturCalon] = useState<Cadangan | null>(null), [putus, aturPutus] = useState(false);
  const baru = toko.nama === '', mati = sibuk !== '';

  const jalankan = async (kerja: string, tugas: () => Promise<void>, pesan: string) => {
    aturGagal(''); aturSibuk(kerja);
    try { await tugas(); } catch (e) {
      aturGagal(e instanceof CadanganSalah ? e.message : e instanceof GalatDrive ? (e.sebab === 'jaringan' ? 'Tidak ada internet. Coba lagi.' : PESAN_GAGAL[e.sebab]) : pesan);
    }
    aturSibuk('');
  };
  const sambung = async () => {
    const email = await masuk();
    if (!email) return false;
    await simpanToko(db, { drive: email, driveTerakhir: '', driveTunda: '' });
    await segarkan();
    return true;
  };
  const sambungkan = () => jalankan('Menyambungkan...', async () => { if (await sambung()) await cadangkan(true); }, 'Belum tersambung. Coba lagi.');
  const kirim = () => jalankan('Mengirim ke Drive...', () => cadangkan(true), 'Backup belum terkirim. Coba lagi.');
  const lihatDrive = () => jalankan('Membuka Drive...', async () => {
    if (!toko.drive && !(await sambung())) return;
    aturFile(await denganToken((t) => daftarBackup(t)));
  }, 'Daftar backup tidak bisa dibuka. Coba lagi.');
  const ambil = (f: FileDrive) => jalankan('Mengunduh backup...', async () => {
    aturFile(null);
    aturCalon(baca(await denganToken((t) => unduhBackup(t, f.id))));
  }, 'Backup tidak bisa diunduh. Coba lagi.');
  const putuskan = () => jalankan('Memutuskan...', async () => {
    aturPutus(false);
    await keluar();
    await simpanToko(db, { drive: '', driveTerakhir: '', driveTunda: '' });
    await segarkan();
  }, 'Belum terputus. Coba lagi.');

  const buatFile = () => jalankan('Membuat file...', async () => {
    const kini = Date.now();
    await bagikanTeks(await teksBackup(db, kini), `Backup-PageIce-${kunciHari(kini)}.json`);
    await simpanToko(db, { backup: String(kini) });
    await segarkan();
  }, 'Backup belum dibuat. Coba lagi.');
  const pilihFile = () => jalankan('Membuka file...', async () => {
    const teks = await pilihTeks();
    if (teks !== null) aturCalon(baca(teks));
  }, 'File tidak bisa dibuka. Coba unduh filenya ke HP dulu.');
  const ganti = () => jalankan('Memulihkan...', async () => {
    if (!calon) return;
    aturCalon(null);
    await tulisFoto(calon.foto);
    await pulihkan(db, calon);
    // Tanda HP baru: backup berikutnya tidak menimpa backup yang sudah ada di Drive.
    await simpanToko(db, { perangkat: '' });
    aturKeranjang({});
    await segarkan();
    router.replace('/');
  }, 'Data belum dipulihkan. Data lama tetap aman.');

  const panah = <ChevronRight color={W.teksKedua} />;
  const barisDrive = <Baris atas kiri={<Download color={W.teksKedua} />} judul="Pulihkan dari Google Drive" kanan={panah} onPress={mati ? undefined : lihatDrive} />;
  const barisPilih = <Baris kiri={<FileText color={W.teksKedua} />} judul="Pilih file backup" ket="Dari HP ini atau aplikasi lain" kanan={panah} onPress={mati ? undefined : pilihFile} />;
  return (
    <Layar judul={baru ? 'Pulihkan data' : 'Backup'} kembali bawah={baru ? undefined
      : <Tombol mati={mati} Ikon={CloudUpload} teks={sibuk || (toko.drive ? 'Backup sekarang' : 'Sambungkan Google Drive')} onPress={toko.drive ? kirim : sambungkan} />}>
      {gagal ? <Pesan>{gagal}</Pesan> : null}
      {baru ? <>
        <Ket>{sibuk || 'Pakai akun Google yang sama dengan HP lama.'}</Ket>
        <Daftar>{barisDrive}{barisPilih}</Daftar>
        <KebijakanPrivasi />
      </> : <>
        <T gaya="subjudul">{toko.drive ? 'Backup otomatis menyala' : 'Backup otomatis ke Google Drive'}</T>
        {toko.drive ? <>
          <T>{toko.driveTerakhir ? `Terakhir terkirim ${waktu(Number(toko.driveTerakhir))}` : 'Belum ada yang terkirim'}</T>
          {toko.driveTunda && !mati ? <Pesan>{PESAN_GAGAL[toko.driveTunda as SebabGagal] ?? PESAN_GAGAL.lain}</Pesan> : null}
          <Ket>Terkirim setiap tutup jualan ke folder PageIce Backup, akun {toko.drive}.</Ket>
        </> : <Ket>Penjualan, produk, dan foto terkirim sendiri setiap tutup jualan. PageIce hanya bisa membuka file buatannya sendiri di Drive.</Ket>}
        <KebijakanPrivasi />
        <Daftar>
          {barisDrive}{barisPilih}
          <Baris kiri={<CloudUpload color={W.teksKedua} />} judul="Buat file backup" ket={toko.backup ? `Terakhir ${waktu(Number(toko.backup))}` : 'Simpan atau kirim sendiri'} kanan={panah} onPress={mati ? undefined : buatFile} />
        </Daftar>
        {toko.drive ? <Tombol jenis="garis" mati={mati} teks="Putuskan Google Drive" onPress={() => aturPutus(true)} /> : null}
      </>}
      <Lembar buka={file !== null} tutup={() => aturFile(null)} judul="Pilih backup">
        {file?.length ? <Daftar>{file.map((f, i) => (
          <Baris key={f.id} atas={i === 0} judul={waktu(Date.parse(f.modifiedTime))} ket={f.name.replace(/^PageIce \S+ |\.json$/g, '')} kanan={panah} onPress={() => ambil(f)} />
        ))}</Daftar> : <T>Belum ada backup PageIce di akun ini.</T>}
        <Tombol jenis="garis" teks="Batal" onPress={() => aturFile(null)} />
      </Lembar>
      <Lembar buka={calon !== null} tutup={() => aturCalon(null)} judul="Pulihkan data?">
        {calon && <T>Backup {waktu(calon.dibuat)} berisi {calon.tabel.penjualan.length} penjualan dan {calon.tabel.produk.filter((p) => !p.dihapus).length} produk.</T>}
        {!baru && <Pesan>Semua data di HP ini akan diganti dan tidak bisa dikembalikan.</Pesan>}
        <Tombol teks="Pulihkan" onPress={ganti} /><Tombol jenis="garis" teks="Batal" onPress={() => aturCalon(null)} />
      </Lembar>
      <Lembar buka={putus} tutup={() => aturPutus(false)} judul="Putuskan Google Drive?">
        <T>Backup otomatis berhenti. File yang sudah ada di Drive tidak dihapus.</T>
        <Tombol teks="Putuskan" onPress={putuskan} /><Tombol jenis="garis" teks="Batal" onPress={() => aturPutus(false)} />
      </Lembar>
    </Layar>
  );
}
