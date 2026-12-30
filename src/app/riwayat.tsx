import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { aturBatal, daftarPengeluaran, daftarPenjualan, hapusPengeluaran, type Db } from '../lib/data';
import { awalRentang, jam, rp, tanggal } from '../lib/hitung';
import { useBaca, useKasir } from '../lib/keadaan';
import { Baris, Daftar, Ket, Layar, s, Tautan } from '../ui';

export default function Riwayat() {
  const hari = Number(useLocalSearchParams<{ hari: string }>().hari) || 1;
  const { segarkan } = useKasir();
  const isi = useBaca(useCallback(async (d: Db) => {
    const sejak = awalRentang(hari, Date.now());
    const jual = (await daftarPenjualan(d, sejak)).map((j) => ({
      kunci: `j${j.id}`, waktu: j.waktu, judul: rp(j.total), batal: j.batal === 1, aksi: j.batal ? 'Kembalikan' : 'Batalkan',
      ket: `${j.cara === 'qris' ? 'QRIS' : 'Tunai'}${j.batal ? ', dibatalkan' : ''}\n${j.item.map((i) => `${i.jumlah} ${i.nama}`).join(', ')}`,
      ubah: () => aturBatal(d, j.id, !j.batal),
    }));
    const keluar = (await daftarPengeluaran(d, sejak)).map((k) => ({
      kunci: `k${k.id}`, waktu: k.waktu, judul: rp(-k.jumlah), batal: false, aksi: 'Hapus', ket: k.ket, ubah: () => hapusPengeluaran(d, k.id),
    }));
    return [...jual, ...keluar].sort((a, b) => b.waktu - a.waktu);
  }, [hari]));
  return (
    <Layar judul="Semua catatan" kembali>
      <Ket>{hari === 1 ? 'Hari ini' : `${hari} hari terakhir`}. Penjualan yang dibatalkan tetap terlihat.</Ket>
      {isi && (isi.length ? (
        <Daftar>{isi.map((x, i) => <Baris key={x.kunci} atas={i === 0} coret={x.batal} judul={x.judul} ket={`${tanggal(x.waktu)} ${jam(x.waktu)}, ${x.ket}`} kanan={<Tautan teks={x.aksi} onPress={async () => { await x.ubah(); await segarkan(); }} />} />)}</Daftar>
      ) : <View style={s.kosong}><Ket>Belum ada catatan.</Ket></View>)}
    </Layar>
  );
}
