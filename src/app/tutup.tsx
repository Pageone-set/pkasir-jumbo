import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { ringkas, shiftBuka, simpanModalAwal, simpanSelisihCup, simpanTutup, tutupShift, type Db } from '../lib/data';
import { adaAngka, angka, jam, ribu, rp } from '../lib/hitung';
import { useBaca, useKasir } from '../lib/keadaan';
import { Isian, Ket, Layar, Pasangan, Pesan, s, Tombol } from '../ui';

const cekUang = (d: number) => d === 0 ? 'Cocok dengan catatan' : d < 0 ? `Kurang ${rp(-d)} dari catatan` : `Lebih ${rp(d)}, mungkin ada yang belum dicatat`;
const cekCup = (d: number) => d === 0 ? 'Cocok dengan catatan' : d < 0 ? `Kurang ${ribu(-d)} cup, mungkin rusak atau belum dicatat` : `Lebih ${ribu(d)} cup, mungkin ada salah catat`;

export default function Tutup() {
  const { db, toko, segarkan, cadangkan } = useKasir();
  const pakaiShift = toko.shift === '1';
  const isi = useBaca(useCallback(async (d: Db) => ({ r: await ringkas(d, 1, Date.now()), shift: pakaiShift ? await shiftBuka(d) : null }), [pakaiShift]));
  const [modalBaru, aturModal] = useState<string | null>(null), [uang, aturUang] = useState(''), [cup, aturCup] = useState(''), [salah, aturSalah] = useState('');
  const judul = pakaiShift ? 'Tutup shift' : 'Tutup jualan';
  if (!isi || (pakaiShift && !isi.shift)) return <Layar judul={judul} kembali>{isi ? <Ket>Tidak ada shift yang sedang buka.</Ket> : null}</Layar>;

  const { r, shift } = isi;
  const modalTeks = modalBaru ?? (r.modalAwal ? ribu(r.modalAwal) : '');
  const modal = shift ? shift.modal : angka(modalTeks);
  const { tunai, biaya } = shift ?? r;
  const laci = modal + tunai - biaya;
  const dUang = adaAngka(uang) ? angka(uang) - laci : null, dCup = r.sisa !== null && adaAngka(cup) ? angka(cup) - r.sisa : null;
  const simpan = async () => {
    if (dUang === null) return aturSalah('Isi uang tunai yang dihitung.');
    const kini = Date.now();
    if (shift) {
      await tutupShift(db, shift.id, dUang, kini);
      if (dCup !== null) await simpanSelisihCup(db, kini, dCup);
    } else {
      await simpanModalAwal(db, kini, modal);
      await simpanTutup(db, kini, dUang, dCup);
    }
    await segarkan();
    void cadangkan(true); // Berjalan di belakang; bila gagal dicoba lagi saat aplikasi dibuka.
    router.back();
  };
  return (
    <Layar judul={judul} kembali bawah={<Tombol teks={shift ? 'Simpan dan tutup shift' : 'Simpan'} onPress={simpan} />}>
      {shift ? <Ket>{shift.nama}, buka sejak {jam(shift.mulai)}</Ket> : <Isian uang label="Modal kembalian awal" nilai={modalTeks} ubah={aturModal} contoh="Boleh kosong" ket="Uang di laci sebelum mulai jualan." />}
      <View style={s.kartu}>
        <Pasangan kiri="Modal kembalian awal" kanan={rp(modal)} /><Pasangan kiri="Penjualan tunai" kanan={rp(tunai)} /><Pasangan kiri="Pengeluaran" kanan={rp(-biaya)} />
        <View style={s.batas} /><Pasangan tebal={700} kiri="Uang tunai seharusnya" kanan={rp(laci)} />
      </View>
      <Isian uang label="Uang tunai yang dihitung" nilai={uang} ubah={(v) => { aturUang(v); aturSalah(''); }} ket="Hitung semua uang di laci, termasuk modal kembalian." salah={salah} />
      {dUang !== null && <Pesan baik={dUang === 0}>{cekUang(dUang)}</Pesan>}
      {r.sisa === null ? <Ket>Jumlah cup belum diisi hari ini, jadi sisa cup tidak bisa dicocokkan.</Ket> : <Isian uang label="Sisa cup yang dihitung" nilai={cup} ubah={aturCup} ket={`Menurut catatan: ${ribu(r.sisa)} cup.`} />}
      {dCup !== null && <Pesan baik={dCup === 0}>{cekCup(dCup)}</Pesan>}
    </Layar>
  );
}
