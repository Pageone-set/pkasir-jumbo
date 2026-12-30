import { router } from 'expo-router';
import { View } from 'react-native';
import { rp } from '../../lib/hitung';
import { useKasir } from '../../lib/keadaan';
import { Plus } from '../../ikon';
import { Baris, Daftar, GambarProduk, Ket, Layar, s, T, Tombol } from '../../ui';

export default function DaftarProduk() {
  const { produk } = useKasir();
  return (
    <Layar tab judul="Produk" bawah={<Tombol Ikon={Plus} teks="Tambah produk" onPress={() => router.push('/ubah')} />}>
      {produk.length ? (
        <Daftar>{produk.map((p, i) => <Baris key={p.id} atas={i === 0} kiri={<GambarProduk p={p} kecil />} judul={p.nama} ket={p.habis ? 'Habis' : 'Dijual'} kanan={<T tebal={700}>{rp(p.harga)}</T>} onPress={() => router.push({ pathname: '/ubah', params: { id: p.id } })} />)}</Daftar>
      ) : <View style={s.kosong}><T gaya="subjudul">Belum ada produk</T><Ket>Tambahkan minuman pertama.</Ket></View>}
    </Layar>
  );
}
