import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { bagikan } from '../../lib/bagikan';
import { bagikanPdf } from '../../lib/berkas';
import { aturBatal, bacaPenjualan, type Db } from '../../lib/data';
import { dataUri } from '../../lib/foto';
import { rp } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { teksNota } from '../../lib/nota';
import { htmlNota, LEBAR_NOTA, tinggiNota } from '../../lib/pdf';
import { FileText, Share2 } from '../../ikon';
import { Layar, Lembar, Pesan, s, T, Tautan, Tombol, W } from '../../ui';

export default function Selesai() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { db, toko, aturKeranjang, segarkan } = useKasir();
  const j = useBaca(useCallback((d: Db) => bacaPenjualan(d, id), [id]));
  const [kirim, aturKirim] = useState(false), [gagal, aturGagal] = useState(false);
  if (!j) return <Layar hijau>{null}</Layar>;

  const kembali = j.uang - j.total, putih = W.teksPadaAksi;
  const ulangi = async () => {
    await aturBatal(db, j.id, true);
    aturKeranjang(Object.fromEntries(j.item.map((i) => [i.produkId, i.jumlah])));
    await segarkan();
    router.dismissTo('/');
  };
  const pdf = async () => {
    aturKirim(false); aturGagal(false);
    try { await bagikanPdf(htmlNota(toko, await dataUri(toko.logo), j), `Nota-${String(j.id).padStart(4, '0')}.pdf`, { width: LEBAR_NOTA, height: tinggiNota(j, toko.logo !== '') }); } catch { aturGagal(true); }
  };
  return (
    <Layar hijau bawah={<>
      <Tombol besar jenis="sorot" teks="Pembeli berikutnya" onPress={() => router.dismissTo('/')} />
      <Tombol jenis="garisPutih" Ikon={Share2} teks="Kirim nota" onPress={() => aturKirim(true)} />
      <Tautan teks="Salah catat, ulangi" warna={putih} onPress={ulangi} />
    </>}>
      <StatusBar style="light" />
      <View style={s.kosong} accessibilityLiveRegion="polite">
        <T gaya="subjudul" warna={putih}>{j.cara === 'qris' ? 'Tercatat QRIS' : kembali ? 'Kembalian' : 'Uang pas'}</T>
        <T gaya="raksasa" warna={putih} tengah adjustsFontSizeToFit numberOfLines={1}>{rp(kembali || j.total)}</T>
        {kembali > 0 && <T warna={putih}>dari {rp(j.uang)}</T>}
        {gagal && <Pesan>PDF belum dibuat. Coba lagi.</Pesan>}
      </View>
      <Lembar buka={kirim} tutup={() => aturKirim(false)} judul="Kirim nota">
        <Tombol Ikon={Share2} teks="Teks WhatsApp" onPress={() => { aturKirim(false); void bagikan(teksNota(toko, j)); }} />
        <Tombol jenis="garis" Ikon={FileText} teks="PDF" onPress={pdf} />
      </Lembar>
    </Layar>
  );
}
