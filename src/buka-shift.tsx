import { useState } from 'react';
import { View } from 'react-native';
import { bukaShift } from './lib/data';
import { angka } from './lib/hitung';
import { useKasir } from './lib/keadaan';
import { Isian, Ket, Lembar, s, T, Tombol } from './ui';

export function BelumBukaShift() {
  const { db, segarkan } = useKasir();
  const [buka, aturBuka] = useState(false), [nama, aturNama] = useState(''), [modal, aturModal] = useState(''), [salah, aturSalah] = useState('');
  const mulai = async () => {
    if (!nama.trim()) return aturSalah('Isi nama penjaga.');
    await bukaShift(db, nama.trim(), angka(modal), Date.now());
    aturBuka(false);
    await segarkan();
  };
  return (
    <View style={s.kosong}>
      <T gaya="subjudul" tengah>Shift belum dibuka</T>
      <Ket tengah>Catat siapa yang jaga dan uang kembalian awalnya, lalu mulai jualan.</Ket>
      <Tombol teks="Buka shift" onPress={() => aturBuka(true)} />
      <Lembar buka={buka} tutup={() => aturBuka(false)} judul="Buka shift">
        <Isian fokus label="Nama penjaga" nilai={nama} ubah={(v) => { aturNama(v); aturSalah(''); }} contoh="Sri" maks={20} salah={salah} />
        <Isian uang label="Modal kembalian awal" nilai={modal} ubah={aturModal} contoh="50.000" ket="Uang di laci sebelum mulai. Boleh kosong." />
        <Tombol teks="Buka shift" onPress={mulai} />
      </Lembar>
    </View>
  );
}
