import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Switch, View } from 'react-native';
import { shiftBuka, simpanToko, type Db } from '../../lib/data';
import { uriFoto } from '../../lib/foto';
import { jam, tanggal } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { ChevronRight, CloudUpload, QrCode, Store } from '../../ikon';
import { Baris, Daftar, J, Ket, Layar, Pesan, s, W } from '../../ui';

const bacaShift = async (d: Db) => ({ shift: await shiftBuka(d) });

export default function TokoSaya() {
  const { db, toko, segarkan } = useKasir();
  const buka = useBaca(bacaShift)?.shift;
  const [tolak, aturTolak] = useState(false);
  const ubahShift = async (nyala: boolean) => {
    if (!nyala && buka) return aturTolak(true);
    aturTolak(false);
    await simpanToko(db, { shift: nyala ? '1' : '' });
    await segarkan();
  };
  const panah = <ChevronRight color={W.teksKedua} />;
  return (
    <Layar tab judul="Toko">
      <Daftar><Baris atas judul={toko.nama} ket="Ubah nama, logo, dan isi nota" kanan={panah} onPress={() => router.push('/profil')}
        kiri={<View style={s.gambarKecil}>{toko.logo ? <Image source={{ uri: uriFoto(toko.logo) }} style={s.foto} /> : <Store color={W.teksKedua} />}</View>} /></Daftar>
      <Daftar><Baris atas kiri={<QrCode color={W.teksKedua} />} judul="Gambar QRIS" ket={toko.qris ? 'Sudah ada' : 'Belum ada'} kanan={panah} onPress={() => router.push('/qris')} />
        <Baris kiri={<CloudUpload color={W.teksKedua} />} judul="Backup" ket={toko.backup ? `Terakhir ${tanggal(Number(toko.backup))} ${jam(Number(toko.backup))}` : 'Belum pernah'} kanan={panah} onPress={() => router.push('/backup')} />
        <Baris judul="Pakai shift" ket="Untuk toko yang dijaga bergantian" kanan={<Switch value={toko.shift === '1'} onValueChange={ubahShift} accessibilityLabel="Pakai shift" trackColor={{ true: W.aksi, false: W.garisInput }} thumbColor={W.permukaan} />} /></Daftar>
      {tolak && buka && <Pesan>{`Tutup dulu shift ${buka.nama} di menu Laporan.`}</Pesan>}
      <Ket>Data tersimpan di HP ini. Buat backup secara rutin, karena menghapus aplikasi juga menghapus semua catatan. Printer nota menyusul.</Ket>
      <Ket tengah style={{ marginTop: J[4] }}>PageIce, dibuat oleh PageDev</Ket>
    </Layar>
  );
}
