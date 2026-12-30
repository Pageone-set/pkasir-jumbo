import { router } from 'expo-router';
import { Image, View } from 'react-native';
import { uriFoto } from '../../lib/foto';
import { useKasir } from '../../lib/keadaan';
import { ChevronRight, QrCode, Store } from '../../ikon';
import { Baris, Daftar, J, Ket, Layar, s, W } from '../../ui';

export default function TokoSaya() {
  const { toko } = useKasir();
  const panah = <ChevronRight color={W.teksKedua} />;
  return (
    <Layar tab judul="Toko">
      <Daftar><Baris atas judul={toko.nama} ket="Ubah nama, logo, dan isi nota" kanan={panah} onPress={() => router.push('/profil')}
        kiri={<View style={s.gambarKecil}>{toko.logo ? <Image source={{ uri: uriFoto(toko.logo) }} style={s.foto} /> : <Store color={W.teksKedua} />}</View>} /></Daftar>
      <Daftar><Baris atas kiri={<QrCode color={W.teksKedua} />} judul="Gambar QRIS" ket={toko.qris ? 'Sudah ada' : 'Belum ada'} kanan={panah} onPress={() => router.push('/qris')} /></Daftar>
      <Ket>Data hanya tersimpan di HP ini. Menghapus aplikasi akan menghapus semua catatan. Printer dan backup Google Drive menyusul.</Ket>
      <Ket tengah style={{ marginTop: J[4] }}>P.Kasir Jumbo, dibuat oleh PageDev</Ket>
    </Layar>
  );
}
