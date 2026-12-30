import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { hapusProduk, simpanProduk } from '../lib/data';
import { hapusFoto, simpanFoto, uriFoto } from '../lib/foto';
import { angka, ribu } from '../lib/hitung';
import { useKasir } from '../lib/keadaan';
import { KotakFoto } from '../kotak-foto';
import { Trash2 } from '../ikon';
import { Baris, Daftar, Isian, Ket, Layar, Lembar, Pesan, Tombol, W } from '../ui';

export default function Ubah() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { db, produk, segarkan } = useKasir();
  const [p] = useState(() => produk.find((x) => x.id === Number(id)));
  const [nama, aturNama] = useState(p?.nama ?? ''), [harga, aturHarga] = useState(p ? ribu(p.harga) : ''), [modal, aturModal] = useState(p?.modal ? ribu(p.modal) : '');
  const [habis, aturHabis] = useState(Boolean(p?.habis)), [fotoBaru, aturFoto] = useState(''), [tanya, aturTanya] = useState(false);
  const [salah, aturSalah] = useState<'nama' | 'harga' | 'simpan' | ''>('');

  const simpan = async () => {
    if (!nama.trim()) return aturSalah('nama');
    if (!angka(harga)) return aturSalah('harga');
    try {
      const foto = fotoBaru ? await simpanFoto(fotoBaru) : p?.foto ?? '';
      await simpanProduk(db, p?.id ?? null, { nama: nama.trim(), harga: angka(harga), modal: angka(modal), foto, habis: habis ? 1 : 0 });
      if (fotoBaru && p) hapusFoto(p.foto);
    } catch { return aturSalah('simpan'); }
    await segarkan();
    router.back();
  };
  const hapus = async () => {
    if (!p) return;
    await hapusProduk(db, p.id);
    hapusFoto(p.foto);
    aturTanya(false);
    await segarkan();
    router.back();
  };
  return (
    <Layar judul={p ? 'Ubah produk' : 'Tambah produk'} kembali bawah={<Tombol teks="Simpan" onPress={simpan} />}>
      {salah === 'simpan' && <Pesan>Belum tersimpan. Coba lagi, atau pakai foto lain.</Pesan>}
      <KotakFoto uri={fotoBaru || uriFoto(p?.foto ?? '')} teks="Ambil foto atau pilih dari galeri" ubah={aturFoto} />
      <Isian label="Nama" nilai={nama} ubah={(v) => { aturNama(v); aturSalah(''); }} contoh="Teh Tarik" maks={28} salah={salah === 'nama' ? 'Isi nama produk.' : ''} />
      <Isian uang label="Harga jual" nilai={harga} ubah={(v) => { aturHarga(v); aturSalah(''); }} contoh="6.000" salah={salah === 'harga' ? 'Isi harga jual.' : ''} />
      <Isian uang label="Modal per gelas" nilai={modal} ubah={aturModal} contoh="Boleh kosong" ket="Cup, teh, gula. Es batu dicatat di pengeluaran, jangan dua kali." />
      {p && <>
        <Daftar><Baris atas judul="Habis" ket="Tidak bisa dipilih saat jualan" kanan={<Switch value={habis} onValueChange={aturHabis} accessibilityLabel="Habis" trackColor={{ true: W.aksi, false: W.garisInput }} thumbColor={W.permukaan} />} /></Daftar>
        <Tombol jenis="bahaya" Ikon={Trash2} teks="Hapus produk" onPress={() => aturTanya(true)} />
        <Lembar buka={tanya} tutup={() => aturTanya(false)} judul={`Hapus ${p.nama}?`}>
          <Ket>Catatan penjualan lama tetap ada. Kalau hanya kosong hari ini, pakai tombol Habis.</Ket>
          <View style={{ gap: 8 }}><Tombol jenis="bahaya" teks="Hapus" onPress={hapus} /><Tombol jenis="garis" teks="Kembali" onPress={() => aturTanya(false)} /></View>
        </Lembar>
      </>}
    </Layar>
  );
}
