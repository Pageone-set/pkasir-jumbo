import { useState } from 'react';
import { Image, Pressable, StyleSheet } from 'react-native';
import { IzinKamera, pilihFoto } from './lib/pilih-foto';
import { Camera, Images } from './ikon';
import { Ket, Lembar, Pesan, R, Tombol, W } from './ui';

// `uri` bisa foto tersimpan atau foto sementara yang belum disimpan.
export function KotakFoto({ uri, teks, ubah, tinggi = 176, sisiMaks = 640, tanpaKamera }: {
  uri: string; teks: string; ubah: (uri: string) => void; tinggi?: number; sisiMaks?: number; tanpaKamera?: boolean;
}) {
  const [buka, aturBuka] = useState(false), [gagal, aturGagal] = useState('');
  const ambil = async (sumber: 'kamera' | 'galeri') => {
    aturBuka(false); aturGagal('');
    try {
      const baru = await pilihFoto(sumber, sisiMaks);
      if (baru) ubah(baru);
    } catch (e) {
      aturGagal(e instanceof IzinKamera ? 'Izin kamera belum diberikan. Buka pengaturan HP, atau pilih dari galeri.' : 'Gambar tidak bisa dibuka. Coba foto lain.');
    }
  };
  return (
    <>
      <Pressable onPress={() => (tanpaKamera ? void ambil('galeri') : aturBuka(true))} accessibilityRole="button" accessibilityLabel={uri ? `Ganti gambar. ${teks}` : teks} style={[g.kotak, { height: tinggi }]}>
        {uri ? <Image source={{ uri }} style={g.isi} resizeMode={tanpaKamera ? 'contain' : 'cover'} /> : <><Camera color={W.teksKedua} size={32} /><Ket tengah>{teks}</Ket></>}
      </Pressable>
      {gagal ? <Pesan>{gagal}</Pesan> : null}
      <Lembar buka={buka} tutup={() => aturBuka(false)} judul="Pilih gambar">
        <Tombol Ikon={Camera} teks="Kamera" onPress={() => ambil('kamera')} /><Tombol jenis="garis" Ikon={Images} teks="Galeri" onPress={() => ambil('galeri')} />
      </Lembar>
    </>
  );
}
const g = StyleSheet.create({
  kotak: { alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderStyle: 'dashed', borderColor: W.garisInput, borderRadius: R.m, backgroundColor: W.permukaan, overflow: 'hidden' },
  isi: { width: '100%', height: '100%' },
});
