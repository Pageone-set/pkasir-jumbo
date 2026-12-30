import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ringkas, shiftBuka, simpanCup, simpanModalAwal, type Db } from '../../lib/data';
import { adaAngka, angka, cariProduk, isiKeranjang, jam, jumlahGelas, ribu, rp, totalItem, type Produk } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { BelumBukaShift } from '../../buka-shift';
import { Minus } from '../../ikon';
import { Cari, GambarProduk, Isian, J, Ket, Layar, Lembar, Pil, R, s, T, Tautan, Tombol, W } from '../../ui';

function Kartu({ p, n, lebar }: { p: Produk; n: number; lebar: number }) {
  const { ubahJumlah } = useKasir();
  const habis = Boolean(p.habis);
  return (
    <View style={{ width: lebar }}>
      <Pressable onPress={() => ubahJumlah(p.id, 1)} disabled={habis} accessibilityRole="button" accessibilityState={{ disabled: habis }}
        accessibilityLabel={`${p.nama}, ${habis ? 'habis' : rp(p.harga)}${n ? `, ${n} dipilih` : ''}`}
        style={({ pressed }) => [g.kartu, n > 0 && g.pilih, habis && g.habis, pressed && s.tekan]}>
        <GambarProduk p={p} />
        <View style={g.nama}><T tebal={700} tengah numberOfLines={2}>{p.nama}</T><T tengah warna={habis ? W.teksKedua : W.teks}>{habis ? 'Habis' : rp(p.harga)}</T></View>
      </Pressable>
      {n > 0 && (
        <>
          <View style={g.jumlah} pointerEvents="none"><T gaya="judul" warna={W.teksPadaAksi}>{n}</T></View>
          <Pressable onPress={() => ubahJumlah(p.id, -1)} accessibilityRole="button" accessibilityLabel={`Kurangi ${p.nama}`} style={g.kurang}><Minus color={W.aksi} size={24} /></Pressable>
        </>
      )}
    </View>
  );
}

export default function Jualan() {
  const { db, toko, produk, keranjang, segarkan } = useKasir();
  const pakaiShift = toko.shift === '1';
  const isi = useBaca(useCallback(async (d: Db) => ({ r: await ringkas(d, 1, Date.now()), shift: await shiftBuka(d) }), []));
  const r = isi?.r;
  const [cup, aturCup] = useState<string | null>(null), [modal, aturModal] = useState('');
  const [kata, aturKata] = useState('');
  const tampil = cariProduk(produk, kata);
  const item = isiKeranjang(produk, keranjang), n = jumlahGelas(item);
  const lebar = (useWindowDimensions().width - J[4] * 2 - J[3]) / 2;
  const sisa = r?.sisa ?? null;

  const simpan = async () => {
    await simpanCup(db, Date.now(), adaAngka(cup ?? '') ? angka(cup ?? '') : null);
    if (!pakaiShift) await simpanModalAwal(db, Date.now(), angka(modal));
    aturCup(null);
    await segarkan();
  };
  if (!isi) return <Layar tab judul={toko.nama}>{null}</Layar>;
  if (pakaiShift && !isi.shift) return <Layar tab judul={toko.nama}><BelumBukaShift /></Layar>;
  return (
    <Layar tab judul={toko.nama}
      kanan={<Pil teks={sisa === null ? (pakaiShift ? 'Isi jumlah cup' : 'Isi modal & cup') : `Sisa ${ribu(sisa)} cup`} tipis={sisa !== null && sisa <= 10} onPress={() => { aturModal(r?.modalAwal ? ribu(r.modalAwal) : ''); aturCup(r?.cup == null ? '' : ribu(r.cup)); }} />}
      atas={produk.length > 0 && <><Cari label="Cari menu" nilai={kata} ubah={aturKata} />{pakaiShift && isi.shift && <Ket style={{ marginTop: J[2] }}>Shift {isi.shift.nama}, buka sejak {jam(isi.shift.mulai)}</Ket>}</>}
      bawah={produk.length > 0 && <Tombol besar mati={!n} teks={n ? `Bayar ${n}` : 'Ketuk minuman yang dibeli'} teksKanan={n ? rp(totalItem(item)) : undefined} onPress={() => { aturKata(''); router.push('/bayar'); }} />}>
      {tampil.length ? <View style={g.rak}>{tampil.map((p) => <Kartu key={p.id} p={p} n={p.habis ? 0 : keranjang[p.id] ?? 0} lebar={lebar} />)}</View> : produk.length ? (
        <View style={s.kosong}><T gaya="subjudul" tengah>Menu tidak ditemukan</T><Ket tengah>Tidak ada menu bernama “{kata.trim()}”.</Ket><Tautan teks="Lihat semua menu" onPress={() => aturKata('')} /></View>
      ) : (
        <View style={s.kosong}><T gaya="subjudul">Belum ada produk</T><Ket tengah>Tambahkan minuman pertama untuk mulai jualan.</Ket><Tombol teks="Tambah produk" onPress={() => router.push('/ubah')} /></View>
      )}
      <Lembar buka={cup !== null} tutup={() => aturCup(null)} judul={pakaiShift ? 'Cup hari ini' : 'Awal jualan hari ini'}>
        {!pakaiShift && <Isian uang label="Modal kembalian awal" nilai={modal} ubah={aturModal} contoh="50.000" ket="Uang di laci sebelum mulai jualan. Boleh kosong." />}
        <Isian uang label="Jumlah cup yang dibawa" nilai={cup ?? ''} ubah={aturCup} contoh="100" ket="Tambahkan kalau mengambil cup lagi." />
        <Tombol teks="Simpan" onPress={simpan} />
      </Lembar>
    </Layar>
  );
}

const g = StyleSheet.create({
  rak: { flexDirection: 'row', flexWrap: 'wrap', gap: J[3] },
  kartu: { flexGrow: 1, padding: J[2], paddingBottom: J[3], gap: J[2], borderRadius: R.m, borderWidth: 3, borderColor: W.permukaan, backgroundColor: W.permukaan },
  pilih: { borderColor: W.aksi, backgroundColor: W.terpilih }, habis: { borderColor: W.permukaanTekan, backgroundColor: W.latar },
  nama: { flexGrow: 1, justifyContent: 'center' },
  jumlah: { position: 'absolute', right: 6, top: 6, minWidth: 48, height: 48, paddingHorizontal: J[2], borderRadius: 24, backgroundColor: W.aksi, alignItems: 'center', justifyContent: 'center' },
  kurang: { position: 'absolute', left: 6, top: 6, width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: W.aksi, backgroundColor: W.permukaan, alignItems: 'center', justifyContent: 'center' },
});
