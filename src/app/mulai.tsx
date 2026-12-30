import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Logo } from '../logo';
import { simpanToko } from '../lib/data';
import { useKasir } from '../lib/keadaan';
import { Isian, Ket, Layar, s, T, Tombol } from '../ui';

export default function Mulai() {
  const { db, segarkan } = useKasir();
  const [nama, aturNama] = useState('');
  const [salah, aturSalah] = useState('');
  const mulai = async () => {
    if (!nama.trim()) return aturSalah('Isi nama toko dulu.');
    await simpanToko(db, { nama: nama.trim() });
    await segarkan();
  };
  return (
    <Layar bawah={<><Tombol besar teks="Mulai jualan" onPress={mulai} /><Tombol jenis="garis" teks="Pulihkan dari backup" onPress={() => router.push('/backup')} /></>}>
      <View style={[s.kosong, { flexGrow: 0 }]}>
        <Logo ukuran={104} />
        <T gaya="judul" tengah accessibilityRole="header">Nama jualanmu apa?</T>
        <Ket tengah>Muncul di aplikasi dan nota. Bisa diubah kapan saja.</Ket>
      </View>
      <Isian label="Nama toko" nilai={nama} ubah={(v) => { aturNama(v); aturSalah(''); }} contoh="Es Teh Bu Sri" maks={28} salah={salah} />
    </Layar>
  );
}
