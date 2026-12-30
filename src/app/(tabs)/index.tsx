import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ringkas, shiftBuka, simpanCup, simpanModalAwal, type Db } from '../../lib/data';
import { adaAngka, angka, cariProduk, isiKeranjang, jam, jumlahGelas, ribu, rp, totalItem, type Item, type Produk } from '../../lib/hitung';
import { useBaca, useKasir } from '../../lib/keadaan';
import { lebarKartu } from '../../lib/tata';
import { BelumBukaShift } from '../../buka-shift';
import { Denyut, Tekan } from '../../gerak';
import { uriFoto } from '../../lib/foto';
import { Minus, Plus } from '../../ikon';
import { Cari, GambarProduk, Isian, J, Ket, Layar, Lembar, Pil, R, s, T, Tautan, Tombol, useSamping, W } from '../../ui';

function Kartu({ p, n, lebar, tinggi, tanpaKurang }: { p: Produk; n: number; lebar: number; tinggi: number; tanpaKurang: boolean }) {
  const { ubahJumlah } = useKasir();
  const habis = Boolean(p.habis);
  return (
    <View style={{ width: lebar }}>
      <Tekan onPress={() => ubahJumlah(p.id, 1)} disabled={habis} accessibilityRole="button" accessibilityState={{ disabled: habis }}
        accessibilityLabel={`${p.nama}, ${habis ? 'habis' : rp(p.harga)}${n ? `, ${n} dipilih` : ''}`}
        style={[g.kartu, n > 0 && g.pilih]}>
        <Denyut nilai={n} naikSaja dari={1.08}><GambarProduk p={p} tinggi={tinggi} /></Denyut>
        <View style={[g.nama, tinggi < 100 && { paddingHorizontal: J[1] }]}><T numberOfLines={2} warna={habis ? W.teksKedua : W.teks}>{p.nama}</T><T tebal={800} warna={habis ? W.teksKedua : W.teks}>{habis ? 'Habis' : rp(p.harga)}</T></View>
      </Tekan>
      {n > 0 && (
        <>
          <View style={g.tempatJumlah} pointerEvents="none"><Denyut nilai={n} muncul dari={1.3} style={g.jumlah}><T gaya="subjudul" tebal={800} warna={W.teksPadaAksi}>{n}</T></Denyut></View>
          {tanpaKurang ? null : <Tekan kecil={0.85} onPress={() => ubahJumlah(p.id, -1)} accessibilityRole="button" accessibilityLabel={`Kurangi ${p.nama}`} style={g.kurang}><View style={g.bulat}><Minus color={W.aksi} size={22} /></View></Tekan>}
        </>
      )}
    </View>
  );
}

// Panel pesanan di sisi kanan saat landscape.
function Pesanan({ item, ringkas: singkat }: { item: Item[]; ringkas: boolean }) {
  const { produk, ubahJumlah } = useKasir();
  return (
    <>
      <Ket accessibilityRole="header">Pesanan</Ket>
      {item.length ? item.map((i) => {
        const p = produk.find((x) => x.id === i.produkId);
        return (
          <View key={i.produkId} style={g.pesan}>
            {p && !singkat ? <GambarProduk p={p} kecil /> : null}
            <View style={s.penuh}>
              <T numberOfLines={2}>{i.nama}</T>
              <View style={g.baris}>
                <T tebal={800} style={s.penuh}>{rp(i.jumlah * i.harga)}</T>
                <Tekan kecil={0.85} onPress={() => ubahJumlah(i.produkId, -1)} accessibilityRole="button" accessibilityLabel={`Kurangi ${i.nama}`} style={g.langkah}><View style={g.kotak}><Minus color={W.teks} size={18} /></View></Tekan>
                <Denyut nilai={i.jumlah} dari={1.3}><T tebal={800} tengah style={g.angka}>{i.jumlah}</T></Denyut>
                <Tekan kecil={0.85} onPress={() => ubahJumlah(i.produkId, 1)} accessibilityRole="button" accessibilityLabel={`Tambah ${i.nama}`} style={g.langkah}><View style={[g.kotak, g.tambah]}><Plus color={W.teksPadaSorot} size={18} /></View></Tekan>
              </View>
            </View>
          </View>
        );
      }) : <Ket>Ketuk minuman yang dibeli.</Ket>}
    </>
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
  const { width, height } = useWindowDimensions(), samping = useSamping();
  const lebar = lebarKartu(width, height, useSafeAreaInsets()), pendek = samping && height < 520;
  const tinggi = pendek ? 84 : Math.min(168, Math.round(lebar * 0.74));
  const bayar = () => { aturKata(''); router.push('/bayar'); };
  const sisa = r?.sisa ?? null;

  const simpan = async () => {
    await simpanCup(db, Date.now(), adaAngka(cup ?? '') ? angka(cup ?? '') : null);
    if (!pakaiShift) await simpanModalAwal(db, Date.now(), angka(modal));
    aturCup(null);
    await segarkan();
  };
  if (!isi) return <Layar tab judul={toko.nama}>{null}</Layar>;
  if (pakaiShift && !isi.shift) return <Layar tab judul={toko.nama}><BelumBukaShift /></Layar>;
  const ketShift = pakaiShift && isi.shift ? <Ket style={samping ? undefined : { marginTop: J[2] }}>Shift {isi.shift.nama}, buka sejak {jam(isi.shift.mulai)}</Ket> : null;
  const logo = toko.logo ? <Image source={{ uri: uriFoto(toko.logo) }} style={g.logo} /> : null;
  // Tombol cup berbagi baris dengan pencarian, supaya nama toko mendapat satu baris penuh.
  const pil = <Pil teks={sisa === null ? (pakaiShift ? 'Isi jumlah cup' : 'Isi modal & cup') : `Sisa ${ribu(sisa)} cup`} tipis={sisa !== null && sisa <= 10} onPress={() => { aturModal(r?.modalAwal ? ribu(r.modalAwal) : ''); aturCup(r?.cup == null ? '' : ribu(r.cup)); }} />;
  const ada = produk.length > 0;
  return (
    <Layar tab lebar judul={samping && ada ? undefined : toko.nama} depan={logo}
      panel={ada && <><View style={g.toko}>{logo}<T gaya="subjudul" tebal={800} numberOfLines={2} accessibilityRole="header" style={s.penuh}>{toko.nama}</T></View>{ketShift}<Pesanan item={item} ringkas={pendek} /></>}
      atas={ada && <><View style={g.alat}><View style={s.penuh}><Cari label="Cari menu" nilai={kata} ubah={aturKata} /></View>{pil}</View>{samping ? null : ketShift}</>}
      bawah={ada && (samping ? <>
        <View style={g.total}><Ket style={s.penuh}>Total</Ket><Denyut nilai={totalItem(item)} dari={1.1}><T gaya="judul">{rp(totalItem(item))}</T></Denyut></View>
        <Tombol besar jenis="sorot" mati={!n} teks="Bayar" onPress={bayar} />
      </> : <Tombol besar jenis="sorot" mati={!n} teks={n ? `Bayar ${n}` : 'Ketuk minuman yang dibeli'} teksKanan={n ? rp(totalItem(item)) : undefined} onPress={bayar} />)}>
      {tampil.length ? <View style={g.rak}>{tampil.map((p) => <Kartu key={p.id} p={p} n={p.habis ? 0 : keranjang[p.id] ?? 0} lebar={lebar} tinggi={tinggi} tanpaKurang={samping} />)}</View> : produk.length ? (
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
  rak: { flexDirection: 'row', flexWrap: 'wrap', gap: J[3] }, logo: { width: 40, height: 40, borderRadius: 20 }, alat: { flexDirection: 'row', gap: J[2] },
  toko: { flexDirection: 'row', alignItems: 'center', gap: J[3], paddingBottom: J[1] },
  kartu: { flexGrow: 1, padding: J[2], paddingBottom: J[3], gap: J[2], borderRadius: R.l, borderWidth: 2, borderColor: W.permukaan, backgroundColor: W.permukaan },
  pilih: { borderColor: W.aksi, backgroundColor: W.terpilih },
  nama: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: J[2] },
  tempatJumlah: { position: 'absolute', right: J[2], top: J[2] },
  jumlah: { minWidth: 40, height: 40, paddingHorizontal: J[2], borderRadius: 20, backgroundColor: W.aksi, alignItems: 'center', justifyContent: 'center' },
  kurang: { position: 'absolute', left: J[1], top: J[1], width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  bulat: { width: 40, height: 40, borderRadius: 20, backgroundColor: W.latar, alignItems: 'center', justifyContent: 'center' },
  pesan: { flexDirection: 'row', gap: J[2], paddingTop: J[3], borderTopWidth: 1, borderTopColor: W.garis }, baris: { flexDirection: 'row', alignItems: 'center', marginRight: -J[1] },
  langkah: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }, angka: { minWidth: 22 },
  kotak: { width: 36, height: 34, borderRadius: 10, borderWidth: 1, borderColor: W.garis, backgroundColor: W.latar, alignItems: 'center', justifyContent: 'center' }, tambah: { backgroundColor: W.sorot, borderColor: W.sorot },
  total: { flexDirection: 'row', alignItems: 'center' },
});
