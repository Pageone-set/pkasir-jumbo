import { router } from 'expo-router';
import { useState } from 'react';
import { simpanToko } from '../lib/data';
import { hapusFoto, simpanFoto, uriFoto } from '../lib/foto';
import { useKasir } from '../lib/keadaan';
import { KotakFoto } from '../kotak-foto';
import { Isian, Layar, Pesan, Tombol } from '../ui';

export default function Profil() {
  const { db, toko, segarkan } = useKasir();
  const [nama, aturNama] = useState(toko.nama), [alamat, aturAlamat] = useState(toko.alamat), [pesan, aturPesan] = useState(toko.pesan);
  const [logoBaru, aturLogo] = useState(''), [salah, aturSalah] = useState<'nama' | 'simpan' | ''>('');
  const simpan = async () => {
    if (!nama.trim()) return aturSalah('nama');
    try {
      const logo = logoBaru ? await simpanFoto(logoBaru) : toko.logo;
      await simpanToko(db, { nama: nama.trim(), alamat: alamat.trim(), pesan: pesan.trim(), logo });
      if (logoBaru) hapusFoto(toko.logo);
    } catch { return aturSalah('simpan'); }
    await segarkan();
    router.back();
  };
  return (
    <Layar judul="Nama & nota" kembali bawah={<Tombol teks="Simpan" onPress={simpan} />}>
      {salah === 'simpan' && <Pesan>Belum tersimpan. Coba lagi.</Pesan>}
      <KotakFoto uri={logoBaru || uriFoto(toko.logo)} teks="Pilih logo toko (boleh kosong)" ubah={aturLogo} />
      <Isian label="Nama toko" nilai={nama} ubah={(v) => { aturNama(v); aturSalah(''); }} maks={28} salah={salah === 'nama' ? 'Isi nama toko.' : ''} />
      <Isian label="Alamat di nota" nilai={alamat} ubah={aturAlamat} contoh="Depan SDN 2, Jl. Melati" maks={60} />
      <Isian label="Pesan di bawah nota" nilai={pesan} ubah={aturPesan} maks={60} />
    </Layar>
  );
}
