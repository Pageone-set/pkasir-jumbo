import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Switch, View } from 'react-native';
import { shiftBuka, simpanToko, type Db, type Toko } from '../../lib/data';
import { uriFoto } from '../../lib/foto';
import { jam, tanggal } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { ChevronRight, CloudUpload, Printer, QrCode, Store } from '../../ikon';
import { Baris, Daftar, KebijakanPrivasi, Ket, Layar, Pesan, s, W } from '../../ui';

const ketBackup = (t: Toko) => t.driveTunda ? 'Belum terkirim ke Google Drive'
  : t.drive ? 'Otomatis ke Google Drive'
  : t.backup ? `Terakhir ${tanggal(Number(t.backup))} ${jam(Number(t.backup))}` : 'Belum pernah';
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
        <Baris kiri={<CloudUpload color={W.teksKedua} />} judul="Backup" ket={ketBackup(toko)} kanan={panah} onPress={() => router.push('/backup')} />
        <Baris kiri={<Printer color={W.teksKedua} />} judul="Printer nota" ket={toko.printer ? toko.printerNama : 'Belum ada'} kanan={panah} onPress={() => router.push('/printer')} />
        <Baris judul="Pakai shift" ket="Untuk toko yang dijaga bergantian" kanan={<Switch value={toko.shift === '1'} onValueChange={ubahShift} accessibilityLabel="Pakai shift" trackColor={{ true: W.aksi, false: W.garisInput }} thumbColor={W.permukaan} />} /></Daftar>
      {tolak && buka && <Pesan>{`Tutup dulu shift ${buka.nama} di menu Laporan.`}</Pesan>}
      <Ket>Data tersimpan di HP ini. Buat backup secara rutin, karena menghapus aplikasi juga menghapus semua catatan.</Ket>
      <KebijakanPrivasi />
      <Ket tengah>PageIce, dibuat oleh PageDev</Ket>
    </Layar>
  );
}
