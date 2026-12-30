import { useState } from 'react';
import { Switch } from 'react-native';
import { simpanToko } from '../lib/data';
import { keEscpos } from '../lib/escpos';
import { pesanPrinter, type AlatPrinter } from '../lib/galat-printer';
import { useKasir } from '../lib/keadaan';
import { teksNota } from '../lib/nota';
import { bukaSetelanBluetooth, daftarPrinter, kirimKePrinter } from '../lib/printer';
import { Check, ChevronRight, Printer, Search } from '../ikon';
import { Baris, Daftar, Ket, Layar, Lembar, Pesan, T, Tombol, W } from '../ui';

export default function LayarPrinter() {
  const { db, toko, segarkan } = useKasir();
  const [sibuk, aturSibuk] = useState(''), [gagal, aturGagal] = useState(''), [baik, aturBaik] = useState('');
  const [alat, aturAlat] = useState<AlatPrinter[] | null>(null);
  const mati = sibuk !== '';

  const jalankan = async (kerja: string, tugas: () => Promise<void>) => {
    aturGagal(''); aturBaik(''); aturSibuk(kerja);
    try { await tugas(); } catch (e) { aturGagal(pesanPrinter(e)); }
    aturSibuk('');
  };
  const cari = () => jalankan('Mencari printer...', async () => {
    aturAlat([...(await daftarPrinter())].sort((a, b) => Number(b.printer) - Number(a.printer) || a.nama.localeCompare(b.nama)));
  });
  const simpan = async (d: Parameters<typeof simpanToko>[1]) => { await simpanToko(db, d); await segarkan(); };
  const pilih = async (a: AlatPrinter) => { aturAlat(null); await simpan({ printer: a.alamat, printerNama: a.nama }); };
  const coba = () => jalankan('Mencetak...', async () => {
    const contoh = { id: 0, waktu: Date.now(), total: 6000, cara: 'tunai' as const, uang: 10000, batal: 0, item: [{ produkId: 0, nama: 'Cetak percobaan', harga: 3000, modal: 0, jumlah: 2 }] };
    await kirimKePrinter(toko.printer, keEscpos(teksNota(toko, contoh), toko.nama));
    aturBaik('Terkirim. Cek kertas di printer.');
  });
  const panah = <ChevronRight color={W.teksKedua} />;
  return (
    <Layar judul="Printer nota" kembali bawah={toko.printer
      ? <Tombol mati={mati} Ikon={Printer} teks={sibuk || 'Cetak percobaan'} onPress={coba} />
      : <Tombol mati={mati} Ikon={Search} teks={sibuk || 'Pilih printer'} onPress={cari} />}>
      {gagal ? <Pesan>{gagal}</Pesan> : null}
      {baik ? <Pesan baik>{baik}</Pesan> : null}
      <T gaya="subjudul">{toko.printer ? toko.printerNama : 'Belum ada printer'}</T>
      <Ket>Untuk printer kasir Bluetooth 58 mm. Pasangkan dulu printernya di setelan Bluetooth HP. Sandinya biasanya 0000 atau 1234.</Ket>
      <Daftar>
        <Baris atas judul="Buka setelan Bluetooth" kanan={panah} onPress={() => { void bukaSetelanBluetooth().catch(() => aturGagal('Buka setelan Bluetooth dari HP.')); }} />
        {toko.printer ? <Baris judul="Ganti printer" kanan={panah} onPress={mati ? undefined : cari} /> : null}
        {toko.printer ? <Baris judul="Cetak otomatis" ket="Setiap selesai bayar" kanan={<Switch value={toko.cetakOtomatis === '1'} onValueChange={(n) => { void simpan({ cetakOtomatis: n ? '1' : '' }); }} accessibilityLabel="Cetak otomatis" trackColor={{ true: W.aksi, false: W.garisInput }} thumbColor={W.permukaan} />} /> : null}
      </Daftar>
      {toko.printer ? <Tombol jenis="garis" mati={mati} teks="Lepas printer" onPress={() => { void simpan({ printer: '', printerNama: '', cetakOtomatis: '' }); }} /> : null}
      <Lembar buka={alat !== null} tutup={() => aturAlat(null)} judul="Pilih printer">
        {alat?.length ? <Daftar>{alat.map((a, i) => <Baris key={a.alamat} atas={i === 0} judul={a.nama} ket={a.printer ? 'Printer' : 'Perangkat Bluetooth'} kanan={a.alamat === toko.printer ? <Check color={W.aksi} /> : panah} onPress={() => { void pilih(a); }} />)}</Daftar>
          : <T>Belum ada perangkat yang dipasangkan. Nyalakan printer, lalu pasangkan di setelan Bluetooth HP.</T>}
        <Tombol jenis="garis" teks="Batal" onPress={() => aturAlat(null)} />
      </Lembar>
    </Layar>
  );
}
