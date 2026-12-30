import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { catatPenjualan } from '../lib/data';
import { uriFoto } from '../lib/foto';
import { angka, isiKeranjang, pecahan, rp, totalItem, type Cara } from '../lib/hitung';
import { useKasir } from '../lib/keadaan';
import { QrCode } from '../ikon';
import { Isian, J, Ket, Layar, Lembar, Pesan, R, T, Tombol } from '../ui';

export default function Bayar() {
  const { db, toko, produk, keranjang, aturKeranjang, segarkan } = useKasir();
  // Dibekukan saat layar dibuka, supaya total tidak berkedip jadi nol setelah keranjang dikosongkan.
  const [item] = useState(() => isiKeranjang(produk, keranjang));
  const total = totalItem(item), tinggi = useWindowDimensions().height;
  const [lain, aturLain] = useState<string | null>(null);
  const [salah, aturSalah] = useState('');
  const [qris, aturQris] = useState(false);
  const [gagal, aturGagal] = useState(false);
  const sibuk = useRef(false);

  const catat = async (cara: Cara, uang: number) => {
    if (sibuk.current) return; // ketukan ganda tidak boleh mencatat dua kali
    sibuk.current = true;
    try {
      const id = await catatPenjualan(db, produk, keranjang, cara, uang, Date.now());
      aturLain(null); aturQris(false); aturKeranjang({});
      await segarkan();
      router.replace({ pathname: '/selesai/[id]', params: { id, cetak: toko.cetakOtomatis } });
    } catch {
      sibuk.current = false;
      aturLain(null); aturQris(false); aturGagal(true);
    }
  };
  const hitungLain = () => {
    const uang = angka(lain ?? '');
    if (uang < total) return aturSalah(`Masih kurang ${rp(total - uang)}.`);
    void catat('tunai', uang);
  };
  return (
    <Layar judul="Bayar" kembali bawah={<Tombol jenis="garis" Ikon={QrCode} teks="Bayar dengan QRIS" onPress={() => aturQris(true)} />}>
      <View><T gaya="raksasa" adjustsFontSizeToFit numberOfLines={1}>{rp(total)}</T><Ket>{item.map((i) => `${i.jumlah} ${i.nama}`).join(', ')}</Ket></View>
      {gagal && <Pesan>Belum tersimpan. Coba lagi.</Pesan>}
      <T gaya="subjudul" style={{ marginTop: J[3] }}>Uang yang diterima</T>
      <Tombol besar jenis="sorot" teks="Uang pas" onPress={() => catat('tunai', total)} />
      <View style={g.grid}>
        {pecahan(total).map((n) => <Tombol key={n} besar jenis="garis" teks={rp(n)} onPress={() => catat('tunai', n)} style={g.sel} />)}
        <Tombol besar jenis="garis" teks="Jumlah lain" onPress={() => { aturSalah(''); aturLain(''); }} style={g.sel} />
      </View>
      <Lembar buka={lain !== null} tutup={() => aturLain(null)} judul="Uang yang diterima">
        <Isian uang fokus label="Jumlah" nilai={lain ?? ''} ubah={(v) => { aturLain(v); aturSalah(''); }} salah={salah} ket={`Total ${rp(total)}`} />
        <Tombol teks="Hitung kembalian" onPress={hitungLain} />
      </Lembar>
      <Lembar buka={qris} tutup={() => aturQris(false)} judul={rp(total)}>
        {toko.qris ? <Image source={{ uri: uriFoto(toko.qris) }} style={[g.qris, { height: Math.min(340, tinggi * 0.55) }]} resizeMode="contain" accessibilityLabel="QRIS toko" /> : <Ket>Gambar QRIS belum ada. Tambahkan di menu Toko.</Ket>}
        <Ket>Cek dulu uangnya sudah masuk di aplikasi bank atau dompet digital.</Ket>
        <Tombol teks="Uang sudah masuk" onPress={() => catat('qris', total)} />
        <Tombol jenis="garis" teks="Kembali" onPress={() => aturQris(false)} />
      </Lembar>
    </Layar>
  );
}
const g = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: J[2] }, sel: { flexGrow: 1, flexBasis: '45%' },
  qris: { width: '100%', borderRadius: R.s, backgroundColor: '#FFFFFF' },
});
