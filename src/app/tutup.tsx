import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { ringkas, simpanTutup, type Db } from '../lib/data';
import { adaAngka, angka, ribu, rp } from '../lib/hitung';
import { useBaca, useKasir } from '../lib/keadaan';
import { Isian, Ket, Layar, Pasangan, Pesan, s, Tombol } from '../ui';

const cekUang = (d: number) => d === 0 ? 'Cocok dengan catatan' : d < 0 ? `Kurang ${rp(-d)} dari catatan` : `Lebih ${rp(d)}, mungkin ada yang belum dicatat`;
const cekCup = (d: number) => d === 0 ? 'Cocok dengan catatan' : d < 0 ? `Kurang ${ribu(-d)} cup, mungkin rusak atau belum dicatat` : `Lebih ${ribu(d)} cup, mungkin ada salah catat`;

export default function Tutup() {
  const { db, segarkan } = useKasir();
  const r = useBaca(useCallback((d: Db) => ringkas(d, 1, Date.now()), []));
  const [uang, aturUang] = useState(''), [cup, aturCup] = useState(''), [salah, aturSalah] = useState('');
  if (!r) return <Layar judul="Tutup jualan" kembali>{null}</Layar>;
  const dUang = adaAngka(uang) ? angka(uang) - r.laci : null, dCup = r.sisa !== null && adaAngka(cup) ? angka(cup) - r.sisa : null;
  const simpan = async () => {
    if (dUang === null) return aturSalah('Isi uang tunai yang dihitung.');
    await simpanTutup(db, Date.now(), dUang, dCup);
    await segarkan();
    router.back();
  };
  return (
    <Layar judul="Tutup jualan" kembali bawah={<Tombol teks="Simpan" onPress={simpan} />}>
      <View style={s.kartu}>
        <Pasangan kiri="Penjualan tunai" kanan={rp(r.tunai)} /><Pasangan kiri="Pengeluaran" kanan={rp(-r.biaya)} />
        <View style={s.batas} /><Pasangan tebal={700} kiri="Uang tunai seharusnya" kanan={rp(r.laci)} />
      </View>
      <Isian uang label="Uang tunai yang dihitung" nilai={uang} ubah={(v) => { aturUang(v); aturSalah(''); }} ket="Jangan ikutkan uang modal kembalian." salah={salah} />
      {dUang !== null && <Pesan baik={dUang === 0}>{cekUang(dUang)}</Pesan>}
      {r.sisa === null ? <Ket>Jumlah cup belum diisi hari ini, jadi sisa cup tidak bisa dicocokkan.</Ket> : <Isian uang label="Sisa cup yang dihitung" nilai={cup} ubah={aturCup} ket={`Menurut catatan: ${ribu(r.sisa)} cup.`} />}
      {dCup !== null && <Pesan baik={dCup === 0}>{cekCup(dCup)}</Pesan>}
    </Layar>
  );
}
