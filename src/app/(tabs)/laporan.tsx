import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { bagikan } from '../../lib/bagikan';
import { bagikanPdf, cetak } from '../../lib/berkas';
import { catatPengeluaran, daftarPengeluaran, daftarShift, perHari, ringkas, type Db } from '../../lib/data';
import { keEscpos } from '../../lib/escpos';
import { pesanPrinter } from '../../lib/galat-printer';
import { kirimKePrinter } from '../../lib/printer';
import { dataUri } from '../../lib/foto';
import { angka, awalRentang, jam, kunciHari, rp, tanggal, teksSelisih } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { teksLaporan } from '../../lib/nota';
import { htmlLaporan } from '../../lib/pdf';
import { ChevronRight, FileText, Plus, Printer, ReceiptText, Share2, Wallet } from '../../ikon';
import { Baris, Daftar, Gelas, Isian, J, Ket, Layar, Lembar, Pasangan, Pesan, Pil, R, s, T, Tombol, W } from '../../ui';

const RENTANG = [[1, 'Hari ini'], [7, '7 hari'], [30, '30 hari']] as const;

function Pengeluaran({ buka, tutup }: { buka: boolean; tutup: () => void }) {
  const { db, segarkan } = useKasir();
  const [ket, aturKet] = useState(''), [jumlah, aturJumlah] = useState(''), [salah, aturSalah] = useState<'ket' | 'jumlah' | ''>('');
  const simpan = async () => {
    if (!ket.trim()) return aturSalah('ket');
    if (!angka(jumlah)) return aturSalah('jumlah');
    await catatPengeluaran(db, ket.trim(), angka(jumlah), Date.now());
    aturKet(''); aturJumlah(''); tutup();
    await segarkan();
  };
  return (
    <Lembar buka={buka} tutup={tutup} judul="Catat pengeluaran">
      <Isian fokus label="Untuk apa" nilai={ket} ubah={(v) => { aturKet(v); aturSalah(''); }} contoh="Es batu" maks={28} salah={salah === 'ket' ? 'Isi untuk apa.' : ''} />
      <Isian uang label="Jumlah" nilai={jumlah} ubah={(v) => { aturJumlah(v); aturSalah(''); }} contoh="20.000" ket="Uangnya diambil dari hasil jualan tunai." salah={salah === 'jumlah' ? 'Isi jumlahnya.' : ''} />
      <Tombol teks="Simpan" onPress={simpan} />
    </Lembar>
  );
}

export default function Laporan() {
  const { db, toko } = useKasir();
  const pakaiShift = toko.shift === '1';
  const [kirim, aturKirim] = useState(false), [gagal, aturGagal] = useState(false), [gagalPrinter, aturGagalPrinter] = useState('');
  const [hari, aturHari] = useState<number>(1), [keluar, aturKeluar] = useState(false);
  const isi = useBaca(useCallback(async (d: Db) => ({ r: await ringkas(d, hari, Date.now()), shift: await daftarShift(d, awalRentang(hari, Date.now())) }), [hari]));
  const pil = <View style={s.dua}>{RENTANG.map(([n, t]) => <Pil key={n} teks={t} pilih={n === hari} onPress={() => aturHari(n)} />)}</View>;
  const lembar = <Pengeluaran buka={keluar} tutup={() => aturKeluar(false)} />;
  const catat = <Baris atas kiri={<Wallet color={W.teksKedua} />} judul="Catat pengeluaran" ket="Es batu, gas, parkir" kanan={<Plus color={W.teksKedua} />} onPress={() => aturKeluar(true)} />;
  if (!isi) return <Layar tab judul="Laporan">{pil}</Layar>;
  const { r, shift } = isi, buka = shift.find((x) => !x.selesai);
  const tutup = hari !== 1 ? null : pakaiShift
    ? buka && <Tombol teks={`Tutup shift ${buka.nama}`} onPress={() => router.push('/tutup')} />
    : <Tombol teks={r.selisihUang === null ? 'Tutup jualan' : 'Hitung ulang tutup jualan'} onPress={() => router.push('/tutup')} />;
  const html = async () => {
    const kini = Date.now(), dari = awalRentang(hari, kini);
    return htmlLaporan({ toko, logo: await dataUri(toko.logo), r, hari, dari, kini, shift, harian: await perHari(db, dari), keluar: await daftarPengeluaran(db, dari) });
  };
  const jalankan = async (tugas: (h: string) => Promise<void>) => {
    aturKirim(false); aturGagal(false);
    try { await tugas(await html()); } catch { aturGagal(true); }
  };
  const cetakNota = async () => {
    aturKirim(false); aturGagal(false); aturGagalPrinter('');
    try { await kirimKePrinter(toko.printer, keEscpos(teksLaporan(toko, r, hari, Date.now(), shift), toko.nama)); } catch (e) { aturGagalPrinter(pesanPrinter(e)); }
  };
  if (!r.ada) return (
    <Layar tab judul="Laporan">{pil}
      <View style={s.kosong}><Gelas warna="#A8480F" tinggi={110} /><T gaya="subjudul">Belum ada penjualan</T><Ket tengah>Hasil jualan muncul di sini setelah gelas pertama.</Ket><Tombol teks="Mulai jualan" onPress={() => router.navigate('/')} /></View>
      {pakaiShift && tutup}<Daftar>{catat}</Daftar>{lembar}
    </Layar>
  );
  const putih = W.teksPadaAksi, terbanyak = r.per[0]?.n ?? 1;
  return (
    <Layar tab judul="Laporan">
      {pil}
      <View style={g.panel}>
        <T warna={putih}>Uang masuk</T>
        <T gaya="angka" warna={putih} adjustsFontSizeToFit numberOfLines={1}>{rp(r.total)}</T>
        <View style={g.garis} />
        {[['Terjual', `${r.gelas} gelas`], ['Tunai', rp(r.tunai)], ['QRIS', rp(r.qris)], ['Pengeluaran', rp(r.biaya)], ['Kira-kira untung', rp(r.untung)]].map(([a, b]) => <Pasangan key={a} kiri={a} kanan={b} warna={putih} />)}
      </View>
      {tutup}
      <Tombol jenis="garis" Ikon={Share2} teks="Bagikan laporan" onPress={() => aturKirim(true)} />
      {gagal && <Pesan>PDF belum dibuat. Coba lagi.</Pesan>}
      {gagalPrinter ? <Pesan>{gagalPrinter}</Pesan> : null}
      <Daftar>{catat}
        <Baris kiri={<ReceiptText color={W.teksKedua} />} judul="Semua catatan" kanan={<ChevronRight color={W.teksKedua} />} onPress={() => router.push({ pathname: '/riwayat', params: { hari } })} />
      </Daftar>
      {shift.length > 0 && <>
        <T gaya="subjudul" style={{ marginTop: J[3] }}>Shift</T>
        <Daftar>{shift.map((x, i) => <Baris key={x.id} atas={i === 0} judul={x.nama} kanan={<T tebal={700}>{rp(x.total)}</T>}
          ket={`${tanggal(x.mulai)} ${jam(x.mulai)} - ${x.selesai ? jam(x.selesai) : 'masih buka'}${x.selisih === null ? '' : `\nUang tunai: ${teksSelisih(x.selisih).toLowerCase().replace('rp', 'Rp')}`}`} />)}</Daftar>
      </>}
      {r.per.length > 0 && <>
        <T gaya="subjudul" style={{ marginTop: J[3] }}>Paling laku</T>
        <View style={s.kartu}>{r.per.map((p) => <View key={p.nama} style={{ gap: J[1], marginBottom: J[1] }}><Pasangan kiri={p.nama} kanan={String(p.n)} /><View style={g.rel}><View style={[g.batang, { width: `${(p.n / terbanyak) * 100}%` }]} /></View></View>)}</View>
      </>}
      {lembar}
      <Lembar buka={kirim} tutup={() => aturKirim(false)} judul="Bagikan laporan">
        <Tombol Ikon={FileText} teks="PDF" onPress={() => jalankan((h) => bagikanPdf(h, `Laporan-${kunciHari(Date.now())}${hari > 1 ? `-${hari}hari` : ''}.pdf`))} />
        {toko.printer ? <Tombol jenis="garis" Ikon={Printer} teks="Cetak ke printer nota" onPress={cetakNota} /> : null}
        <Tombol jenis="garis" Ikon={Share2} teks="Teks WhatsApp" onPress={() => { aturKirim(false); void bagikan(teksLaporan(toko, r, hari, Date.now(), shift)); }} />
        <Tombol jenis="garis" Ikon={Printer} teks="Cetak ke printer kertas A4" onPress={() => jalankan(cetak)} />
      </Lembar>
    </Layar>
  );
}
const g = StyleSheet.create({
  panel: { backgroundColor: W.aksi, borderRadius: R.l, padding: J[5], gap: 6 }, garis: { height: 1, backgroundColor: W.teksPadaAksi, opacity: 0.3, marginVertical: J[2] },
  rel: { height: 10, borderRadius: 5, backgroundColor: W.permukaanTekan, overflow: 'hidden' }, batang: { height: 10, borderRadius: 5, backgroundColor: W.sorot },
});
