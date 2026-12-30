import { router } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { Check, ChevronLeft, Search, TriangleAlert, X } from './ikon';
import type { ReactNode } from 'react';
import {
  Image, KeyboardAvoidingView, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { uriFoto } from './lib/foto';
import { adaAngka, angka, ribu, type Produk } from './lib/hitung';
import token from './tokens.json';

export const W = token.warna.terang;
export const J = token.jarak;
export const R = token.lengkung;

const FONT: Record<number, string> = {
  500: 'PlusJakartaSans_500Medium', 600: 'PlusJakartaSans_600SemiBold',
  700: 'PlusJakartaSans_700Bold', 800: 'PlusJakartaSans_800ExtraBold',
};
type Gaya = Exclude<keyof typeof token.tipografi, 'keluarga'>;
export const huruf = (gaya: Gaya, tebal: number = token.tipografi[gaya].tebal): TextStyle => {
  const { ukuran, tinggi } = token.tipografi[gaya];
  return { fontFamily: FONT[tebal], fontSize: ukuran, lineHeight: tinggi, fontVariant: ['tabular-nums'] };
};

export function T({ gaya = 'isi', tebal, warna = W.teks, tengah, style, ...p }: TextProps & { gaya?: Gaya; tebal?: number; warna?: string; tengah?: boolean }) {
  return <Text maxFontSizeMultiplier={1.3} {...p} style={[huruf(gaya, tebal), { color: warna }, tengah && s.teksTengah, style]} />;
}
export const Ket = (p: TextProps & { tengah?: boolean }) => <T gaya="kecil" warna={W.teksKedua} {...p} />;

/* ---------- Kerangka layar ---------- */
export function Layar({ judul, kembali, kanan, atas, bawah, tab, hijau, children }: {
  judul?: string; kembali?: boolean; kanan?: ReactNode; atas?: ReactNode; bawah?: ReactNode; tab?: boolean; hijau?: boolean; children: ReactNode;
}) {
  const tepi = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={[s.penuh, { backgroundColor: hijau ? W.aksi : W.latar, paddingTop: tepi.top }]}>
      {judul !== undefined && (
        <View style={s.kepala}>
          {kembali && (
            <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Kembali" style={s.kembali}>
              <ChevronLeft color={W.teks} size={26} />
            </Pressable>
          )}
          <T gaya="judul" numberOfLines={1} accessibilityRole="header" style={s.penuh}>{judul}</T>
          {kanan}
        </View>
      )}
      {atas ? <View style={s.atas}>{atas}</View> : null}
      <ScrollView style={s.penuh} contentContainerStyle={s.isi} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      {bawah ? <View style={[s.bawah, hijau && s.bawahHijau, { paddingBottom: J[3] + (tab ? 0 : tepi.bottom) }]}>{bawah}</View> : !tab && <View style={{ height: tepi.bottom }} />}
    </KeyboardAvoidingView>
  );
}

export function Lembar({ buka, tutup, judul, children }: { buka: boolean; tutup: () => void; judul: string; children: ReactNode }) {
  const tepi = useSafeAreaInsets();
  return (
    <Modal visible={buka} transparent animationType="fade" onRequestClose={tutup} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={s.penuh}>
        <Pressable style={s.tirai} onPress={tutup} accessibilityLabel="Tutup" />
        <View style={s.lembar}>
          <ScrollView contentContainerStyle={[s.lembarIsi, { paddingBottom: J[5] + tepi.bottom }]} keyboardShouldPersistTaps="handled">
            <T gaya="judul" accessibilityRole="header">{judul}</T>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---------- Tombol ---------- */
type Jenis = 'utama' | 'garis' | 'sorot' | 'bahaya' | 'garisPutih';
const JENIS: Record<Jenis, { latar: string; tekan: string; garis: string; teks: string }> = {
  utama: { latar: W.aksi, tekan: W.aksiTekan, garis: W.aksi, teks: W.teksPadaAksi },
  garis: { latar: W.permukaan, tekan: W.terpilih, garis: W.aksi, teks: W.aksi },
  sorot: { latar: W.sorot, tekan: W.sorot, garis: W.sorot, teks: W.teksPadaSorot },
  bahaya: { latar: W.permukaan, tekan: W.bahayaLatar, garis: W.bahaya, teks: W.bahaya },
  garisPutih: { latar: W.aksi, tekan: W.aksiTekan, garis: W.teksPadaAksi, teks: W.teksPadaAksi },
};
export function Tombol({ teks, teksKanan, Ikon, jenis = 'utama', besar, mati, onPress, style }: {
  teks: string; teksKanan?: string; Ikon?: LucideIcon; jenis?: Jenis; besar?: boolean; mati?: boolean; onPress: () => void; style?: StyleProp<ViewStyle>;
}) {
  const j = JENIS[jenis];
  const warna = mati ? W.teksKedua : j.teks;
  return (
    <Pressable
      onPress={onPress} disabled={mati} accessibilityRole="button" accessibilityState={{ disabled: Boolean(mati) }}
      style={({ pressed }) => [s.tombol, { minHeight: besar ? 64 : 56, backgroundColor: pressed ? j.tekan : j.latar, borderColor: j.garis }, teksKanan !== undefined && s.pisah, mati && s.mati, pressed && s.tekan, style]}>
      {Ikon && <Ikon color={warna} size={22} />}
      <T gaya="subjudul" warna={warna} style={s.susut} tengah>{teks}</T>
      {teksKanan !== undefined && <T gaya="subjudul" tebal={800} warna={warna}>{teksKanan}</T>}
    </Pressable>
  );
}
export const Tautan = ({ teks, warna = W.aksi, onPress }: { teks: string; warna?: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={s.tautan}>
    <T tebal={700} warna={warna} tengah style={s.garisBawah}>{teks}</T>
  </Pressable>
);
export const KebijakanPrivasi = () => <Tautan teks="Kebijakan privasi" onPress={() => { void Linking.openURL('https://pageone-set.github.io/pageice/privasi/'); }} />;
export const Pil = ({ teks, pilih, tipis, onPress }: { teks: string; pilih?: boolean; tipis?: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: Boolean(pilih) }}
    style={[s.pil, pilih && s.pilPilih, tipis && s.pilTipis]}>
    <T gaya="kecil" tebal={700} warna={pilih ? W.permukaan : tipis ? W.bahaya : W.teks}>{teks}</T>
  </Pressable>
);

/* ---------- Isian ---------- */
export function Isian({ label, nilai, ubah, contoh, ket, salah, uang, maks = 40, fokus }: {
  label: string; nilai: string; ubah: (v: string) => void; contoh?: string; ket?: string; salah?: string; uang?: boolean; maks?: number; fokus?: boolean;
}) {
  return (
    <View style={s.isian}>
      <T tebal={700}>{label}</T>
      <TextInput
        value={nilai} onChangeText={(v) => ubah(uang ? (adaAngka(v) ? ribu(angka(v)) : '') : v)} placeholder={contoh} placeholderTextColor={W.teksKedua}
        accessibilityLabel={label} accessibilityHint={salah ?? ket} keyboardType={uang ? 'number-pad' : 'default'} maxLength={uang ? 13 : maks} autoFocus={fokus}
        maxFontSizeMultiplier={1.3} style={[s.kotak, salah ? s.kotakSalah : null]} />
      {salah ? <T gaya="kecil" warna={W.bahaya} accessibilityLiveRegion="polite">{salah}</T> : ket ? <Ket>{ket}</Ket> : null}
    </View>
  );
}
export const Cari = ({ nilai, ubah, label }: { nilai: string; ubah: (v: string) => void; label: string }) => (
  <View style={s.cari}>
    <Search color={W.teksKedua} size={22} />
    <TextInput value={nilai} onChangeText={ubah} placeholder={label} placeholderTextColor={W.teksKedua} accessibilityLabel={label}
      returnKeyType="search" autoCorrect={false} maxLength={28} maxFontSizeMultiplier={1.3} style={s.cariIsi} />
    {nilai ? <Pressable onPress={() => ubah('')} accessibilityRole="button" accessibilityLabel="Hapus pencarian" style={s.cariHapus}><X color={W.teks} size={22} /></Pressable> : null}
  </View>
);
export const Pesan = ({ baik, children }: { baik?: boolean; children: string }) => {
  const warna = baik ? W.aksi : W.bahaya, Ikon = baik ? Check : TriangleAlert;
  return (
    <View accessibilityLiveRegion="polite" style={[s.pesan, { backgroundColor: baik ? W.terpilih : W.bahayaLatar }]}>
      <Ikon color={warna} size={22} /><T tebal={700} warna={warna} style={s.penuh}>{children}</T>
    </View>
  );
};

/* ---------- Daftar ---------- */
export const Daftar = ({ children }: { children: ReactNode }) => <View style={s.daftar}>{children}</View>;
export function Baris({ kiri, judul, ket, kanan, onPress, coret, atas }: {
  kiri?: ReactNode; judul: string; ket?: string; kanan?: ReactNode; onPress?: () => void; coret?: boolean; atas?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessible={Boolean(onPress)} accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [s.baris, !atas && s.batas, pressed && { backgroundColor: W.permukaanTekan }]}>
      {kiri}
      <View style={s.penuh}><T tebal={700} style={coret && s.coret}>{judul}</T>{ket ? <Ket>{ket}</Ket> : null}</View>
      {kanan}
    </Pressable>
  );
}
export const Pasangan = ({ kiri, kanan, warna, tebal = 500 }: { kiri: string; kanan: string; warna?: string; tebal?: number }) => (
  <View style={s.pasangan}><T warna={warna} tebal={tebal} style={s.penuh}>{kiri}</T><T warna={warna} tebal={800}>{kanan}</T></View>
);

/* ---------- Gambar ---------- */
export const Gelas = ({ warna, tinggi = 74 }: { warna: string; tinggi?: number }) => (
  <Svg width={(tinggi * 54) / 74} height={tinggi} viewBox="0 0 54 74">
    <Path d="M31 20 36 2" stroke={W.teks} strokeWidth={4.5} strokeLinecap="round" />
    <Path d="M8 20h38l-4 48a5 5 0 0 1-5 4H17a5 5 0 0 1-5-4Z" fill={warna} />
    <Path d="M8 20h38l-.9 10H8.9Z" fill="#fff" opacity={0.55} />
    <Rect x={15} y={35} width={10} height={10} rx={3} fill="#fff" opacity={0.45} />
    <Rect x={28} y={40} width={10} height={10} rx={3} fill="#fff" opacity={0.35} />
    <Rect x={3} y={14} width={48} height={7} rx={3.5} fill={W.teks} />
  </Svg>
);
export const GambarProduk = ({ p, kecil }: { p: Produk; kecil?: boolean }) => (
  <View style={[kecil ? s.gambarKecil : s.gambar, Boolean(p.habis) && s.pudar]}>
    {p.foto ? <Image source={{ uri: uriFoto(p.foto) }} style={s.foto} resizeMode="cover" /> : <Gelas warna={p.warna} tinggi={kecil ? 40 : 74} />}
  </View>
);

export const s = StyleSheet.create({
  penuh: { flex: 1 }, susut: { flexShrink: 1 }, teksTengah: { textAlign: 'center' }, dua: { flexDirection: 'row', gap: J[2] },
  kosong: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: J[2], paddingHorizontal: J[5], paddingVertical: J[8] },
  kepala: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: J[2], paddingHorizontal: J[4], paddingTop: J[2] },
  kembali: { width: 48, height: 48, marginLeft: -J[3], alignItems: 'center', justifyContent: 'center' },
  isi: { flexGrow: 1, gap: J[3], paddingHorizontal: J[4], paddingTop: J[3], paddingBottom: J[6] },
  bawah: { gap: J[2], paddingHorizontal: J[4], paddingTop: J[3], backgroundColor: W.permukaan, borderTopWidth: 1, borderTopColor: W.garis },
  bawahHijau: { backgroundColor: W.aksi, borderTopWidth: 0 },
  tirai: { flex: 1, minHeight: 60, backgroundColor: 'rgba(7, 39, 28, 0.6)' },
  lembar: { flexShrink: 1, backgroundColor: 'rgba(7, 39, 28, 0.6)' },
  lembarIsi: { gap: J[3], padding: J[4], paddingTop: J[5], backgroundColor: W.latar, borderTopLeftRadius: R.l, borderTopRightRadius: R.l },
  tombol: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: J[4], paddingVertical: 6, borderRadius: R.m, borderWidth: 2 },
  pisah: { justifyContent: 'space-between' }, tekan: { transform: [{ scale: 0.98 }] },
  mati: { backgroundColor: W.permukaanTekan, borderColor: W.permukaanTekan },
  tautan: { minHeight: 48, minWidth: 48, justifyContent: 'center', paddingHorizontal: J[2] }, garisBawah: { textDecorationLine: 'underline' },
  pil: { minHeight: 48, justifyContent: 'center', paddingHorizontal: J[4], borderRadius: 99, backgroundColor: W.permukaan, borderWidth: 1, borderColor: W.garis },
  pilPilih: { backgroundColor: W.teks, borderColor: W.teks }, pilTipis: { backgroundColor: W.bahayaLatar, borderColor: W.bahayaLatar },
  isian: { gap: 6 },
  kotak: { ...huruf('subjudul'), lineHeight: undefined, minHeight: 56, paddingHorizontal: 14, color: W.teks, backgroundColor: W.permukaan, borderWidth: 2, borderColor: W.garisInput, borderRadius: R.s },
  atas: { paddingHorizontal: J[4], paddingTop: J[2] },
  cari: { height: 52, flexDirection: 'row', alignItems: 'center', gap: J[2], paddingLeft: 14, borderRadius: R.s, borderWidth: 2, borderColor: W.garisInput, backgroundColor: W.permukaan },
  cariIsi: { ...huruf('isi', 600), lineHeight: undefined, flex: 1, minWidth: 0, alignSelf: 'stretch', paddingVertical: 0, paddingRight: J[2], color: W.teks },
  cariHapus: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  kotakSalah: { borderColor: W.bahaya },
  pesan: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: J[3], paddingHorizontal: 14, borderRadius: R.s },
  daftar: { backgroundColor: W.permukaan, borderRadius: R.m, overflow: 'hidden' },
  baris: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: J[3], paddingHorizontal: J[4], paddingVertical: J[2] },
  batas: { borderTopWidth: 1, borderTopColor: W.garis }, coret: { textDecorationLine: 'line-through', color: W.teksKedua },
  pasangan: { flexDirection: 'row', alignItems: 'center', gap: J[3] },
  kartu: { backgroundColor: W.permukaan, borderRadius: R.m, padding: J[4], gap: J[2] },
  gambar: { height: 96, borderRadius: R.s, backgroundColor: W.latar, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  gambarKecil: { width: 56, height: 56, borderRadius: R.s, backgroundColor: W.latar, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pudar: { opacity: 0.45 }, foto: { width: '100%', height: '100%' },
});
