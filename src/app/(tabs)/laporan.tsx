import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { bagikan } from '../../lib/bagikan';
import { catatPengeluaran, ringkas, type Db } from '../../lib/data';
import { angka, rp } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { teksLaporan } from '../../lib/nota';
import { ChevronRight, Plus, ReceiptText, Share2, Wallet } from '../../ikon';
import { Baris, Daftar, Gelas, Isian, J, Ket, Layar, Lembar, Pasangan, Pil, R, s, T, Tombol, W } from '../../ui';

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
  const { toko } = useKasir();
  const [hari, aturHari] = useState<number>(1), [keluar, aturKeluar] = useState(false);
  const r = useBaca(useCallback((d: Db) => ringkas(d, hari, Date.now()), [hari]));
  const pil = <View style={s.dua}>{RENTANG.map(([n, t]) => <Pil key={n} teks={t} pilih={n === hari} onPress={() => aturHari(n)} />)}</View>;
  const lembar = <Pengeluaran buka={keluar} tutup={() => aturKeluar(false)} />;
  const catat = <Baris atas kiri={<Wallet color={W.teksKedua} />} judul="Catat pengeluaran" ket="Es batu, gas, parkir" kanan={<Plus color={W.teksKedua} />} onPress={() => aturKeluar(true)} />;
  if (!r) return <Layar tab judul="Laporan">{pil}</Layar>;
  if (!r.ada) return (
    <Layar tab judul="Laporan">{pil}
      <View style={s.kosong}><Gelas warna="#A8480F" tinggi={110} /><T gaya="subjudul">Belum ada penjualan</T><Ket tengah>Hasil jualan muncul di sini setelah gelas pertama.</Ket><Tombol teks="Mulai jualan" onPress={() => router.navigate('/')} /></View>
      <Daftar>{catat}</Daftar>{lembar}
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
      {hari === 1 && <Tombol teks={r.selisihUang === null ? 'Tutup jualan' : 'Hitung ulang tutup jualan'} onPress={() => router.push('/tutup')} />}
      <Tombol jenis="garis" Ikon={Share2} teks="Bagikan laporan" onPress={() => bagikan(teksLaporan(toko, r, hari, Date.now()))} />
      <Daftar>{catat}
        <Baris kiri={<ReceiptText color={W.teksKedua} />} judul="Semua catatan" kanan={<ChevronRight color={W.teksKedua} />} onPress={() => router.push({ pathname: '/riwayat', params: { hari } })} />
      </Daftar>
      {r.per.length > 0 && <>
        <T gaya="subjudul" style={{ marginTop: J[3] }}>Paling laku</T>
        <View style={s.kartu}>{r.per.map((p) => <View key={p.nama} style={{ gap: J[1], marginBottom: J[1] }}><Pasangan kiri={p.nama} kanan={String(p.n)} /><View style={g.rel}><View style={[g.batang, { width: `${(p.n / terbanyak) * 100}%` }]} /></View></View>)}</View>
      </>}
      {lembar}
    </Layar>
  );
}
const g = StyleSheet.create({
  panel: { backgroundColor: W.aksi, borderRadius: R.l, padding: J[5], gap: 6 }, garis: { height: 1, backgroundColor: W.teksPadaAksi, opacity: 0.3, marginVertical: J[2] },
  rel: { height: 10, borderRadius: 5, backgroundColor: W.permukaanTekan, overflow: 'hidden' }, batang: { height: 10, borderRadius: 5, backgroundColor: W.sorot },
});
