import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { bagikan } from '../../lib/bagikan';
import { bagikanPdf } from '../../lib/berkas';
import { aturBatal, bacaPenjualan, type Db } from '../../lib/data';
import { keEscpos } from '../../lib/escpos';
import { dataUri } from '../../lib/foto';
import { pesanPrinter } from '../../lib/galat-printer';
import { rp, type Penjualan } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { teksNota } from '../../lib/nota';
import { htmlNota, LEBAR_NOTA, tinggiNota } from '../../lib/pdf';
import { kirimKePrinter } from '../../lib/printer';
import { FileText, Printer, Share2 } from '../../ikon';
import { Denyut } from '../../gerak';
import { Layar, Lembar, Pesan, s, T, Tautan, Tombol, W } from '../../ui';

export default function Selesai() {
  const p = useLocalSearchParams<{ id: string; cetak?: string }>(), id = Number(p.id), otomatis = p.cetak === '1';
  const { db, toko, aturKeranjang, segarkan } = useKasir();
  const j = useBaca(useCallback((d: Db) => bacaPenjualan(d, id), [id]));
  const [kirim, aturKirim] = useState(false), [gagal, aturGagal] = useState(''), [mencetak, aturMencetak] = useState(false);
  const cetak = useCallback(async (n: Penjualan) => {
    aturGagal(''); aturMencetak(true);
    try { await kirimKePrinter(toko.printer, keEscpos(teksNota(toko, n), toko.nama)); } catch (e) { aturGagal(pesanPrinter(e)); }
    aturMencetak(false);
  }, [toko]);
  const sudah = useRef(false); // nota otomatis hanya dicetak satu kali
  useEffect(() => {
    if (!otomatis || !j || !toko.printer || sudah.current) return;
    const t = setTimeout(() => { sudah.current = true; void cetak(j); }, 0);
    return () => { clearTimeout(t); };
  }, [otomatis, j, toko.printer, cetak]);
  if (!j) return <Layar hijau>{null}</Layar>;

  const kembali = j.uang - j.total, putih = W.teksPadaAksi;
  const ulangi = async () => {
    await aturBatal(db, j.id, true);
    aturKeranjang(Object.fromEntries(j.item.map((i) => [i.produkId, i.jumlah])));
    await segarkan();
    router.dismissTo('/');
  };
  const pdf = async () => {
    aturKirim(false); aturGagal('');
    try { await bagikanPdf(htmlNota(toko, await dataUri(toko.logo), j), `Nota-${String(j.id).padStart(4, '0')}.pdf`, { width: LEBAR_NOTA, height: tinggiNota(j, toko.logo !== '') }); } catch { aturGagal('PDF belum dibuat. Coba lagi.'); }
  };
  return (
    <Layar hijau bawah={<>
      <Tombol besar jenis="sorot" teks="Pembeli berikutnya" onPress={() => router.dismissTo('/')} />
      {toko.printer ? <Tombol jenis="garisPutih" mati={mencetak} Ikon={Printer} teks={mencetak ? 'Mencetak...' : 'Cetak nota'} onPress={() => { void cetak(j); }} /> : null}
      <Tombol jenis="garisPutih" Ikon={Share2} teks="Kirim nota" onPress={() => aturKirim(true)} />
      <Tautan teks="Salah catat, ulangi" warna={putih} onPress={ulangi} />
    </>}>
      <StatusBar style="light" />
      <View style={s.kosong} accessibilityLiveRegion="polite">
        <T gaya="subjudul" warna={putih}>{j.cara === 'qris' ? 'Tercatat QRIS' : kembali ? 'Kembalian' : 'Uang pas'}</T>
        <Denyut nilai={j.id} muncul><T gaya="raksasa" warna={putih} tengah adjustsFontSizeToFit numberOfLines={1}>{rp(kembali || j.total)}</T></Denyut>
        {kembali > 0 && <T warna={putih}>dari {rp(j.uang)}</T>}
        {gagal ? <Pesan>{gagal}</Pesan> : null}
      </View>
      <Lembar buka={kirim} tutup={() => aturKirim(false)} judul="Kirim nota">
        <Tombol Ikon={Share2} teks="Teks WhatsApp" onPress={() => { aturKirim(false); void bagikan(teksNota(toko, j)); }} />
        <Tombol jenis="garis" Ikon={FileText} teks="PDF" onPress={pdf} />
      </Lembar>
    </Layar>
  );
}
