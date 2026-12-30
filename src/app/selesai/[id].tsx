import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { View } from 'react-native';
import { bagikan } from '../../lib/bagikan';
import { aturBatal, bacaPenjualan, type Db } from '../../lib/data';
import { rp } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { teksNota } from '../../lib/nota';
import { Share2 } from '../../ikon';
import { Layar, s, T, Tautan, Tombol, W } from '../../ui';

export default function Selesai() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { db, toko, aturKeranjang, segarkan } = useKasir();
  const j = useBaca(useCallback((d: Db) => bacaPenjualan(d, id), [id]));
  if (!j) return <Layar hijau>{null}</Layar>;

  const kembali = j.uang - j.total, putih = W.teksPadaAksi;
  const ulangi = async () => {
    await aturBatal(db, j.id, true);
    aturKeranjang(Object.fromEntries(j.item.map((i) => [i.produkId, i.jumlah])));
    await segarkan();
    router.dismissTo('/');
  };
  return (
    <Layar hijau bawah={<>
      <Tombol besar jenis="sorot" teks="Pembeli berikutnya" onPress={() => router.dismissTo('/')} />
      <Tombol jenis="garisPutih" Ikon={Share2} teks="Kirim nota" onPress={() => bagikan(teksNota(toko, j))} />
      <Tautan teks="Salah catat, ulangi" warna={putih} onPress={ulangi} />
    </>}>
      <StatusBar style="light" />
      <View style={s.kosong} accessibilityLiveRegion="polite">
        <T gaya="subjudul" warna={putih}>{j.cara === 'qris' ? 'Tercatat QRIS' : kembali ? 'Kembalian' : 'Uang pas'}</T>
        <T gaya="raksasa" warna={putih} tengah adjustsFontSizeToFit numberOfLines={1}>{rp(kembali || j.total)}</T>
        {kembali > 0 && <T warna={putih}>dari {rp(j.uang)}</T>}
      </View>
    </Layar>
  );
}
