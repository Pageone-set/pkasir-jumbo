import { useState } from 'react';
import { simpanToko } from '../lib/data';
import { hapusFoto, simpanFoto, uriFoto } from '../lib/foto';
import { useKasir } from '../lib/keadaan';
import { KotakFoto } from '../kotak-foto';
import { Ket, Layar, Pesan } from '../ui';

export default function Qris() {
  const { db, toko, segarkan } = useKasir();
  const [hasil, aturHasil] = useState<'baik' | 'gagal' | ''>('');
  const ganti = async (uri: string) => {
    try {
      const lama = toko.qris;
      await simpanToko(db, { qris: await simpanFoto(uri) });
      hapusFoto(lama);
      await segarkan();
      aturHasil('baik');
    } catch { aturHasil('gagal'); }
  };
  return (
    <Layar judul="Gambar QRIS" kembali>
      <KotakFoto tanpaKamera tinggi={380} sisiMaks={1200} uri={uriFoto(toko.qris)} teks="Pilih gambar QRIS toko dari galeri" ubah={ganti} />
      {hasil ? <Pesan baik={hasil === 'baik'}>{hasil === 'baik' ? 'QRIS tersimpan' : 'Belum tersimpan. Coba lagi.'}</Pesan> : null}
      <Ket>Aplikasi hanya menampilkan gambar ini ke pembeli. Selalu cek uang sudah masuk di aplikasi bank atau dompet digital.</Ket>
    </Layar>
  );
}
