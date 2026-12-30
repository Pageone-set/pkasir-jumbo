// Mengubah teks nota menjadi perintah ESC/POS untuk printer 58 mm (32 huruf per baris).
const ESC = 0x1b;
const GANTI: Record<string, string> = { '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '•': '*', '×': 'x' };

// Printer murah hanya mengenal huruf dasar. Panjang teks dijaga tetap, supaya kolom harga tidak bergeser.
export const hurufDasar = (teks: string) =>
  teks.split('').map((h) => {
    const d = GANTI[h] ?? h.normalize('NFD')[0] ?? ' ';
    return d === '\n' || (d >= ' ' && d <= '~') ? d : ' ';
  }).join('');

const TEBAL = /^(TOTAL|UANG MASUK) /;
export function keEscpos(teks: string, namaToko: string) {
  const isi: number[] = [ESC, 0x40]; // mulai dari setelan awal printer
  const tulis = (s: string) => { for (const h of s) isi.push(h.charCodeAt(0)); };
  const nama = hurufDasar(namaToko.toUpperCase()).replace(/\s+/g, ' ').trim();
  let kepala = nama !== '';
  for (const baris of hurufDasar(teks).split('\n')) {
    const polos = baris.trim();
    kepala = kepala && polos !== '' && nama.includes(polos);
    // Mode cetak: 0x08 tebal, 0x10 tinggi ganda. Lebarnya tetap, jadi 32 huruf masih muat.
    isi.push(ESC, 0x21, kepala ? 0x18 : TEBAL.test(baris) ? 0x08 : 0);
    tulis(`${baris.trimEnd()}\n`);
  }
  isi.push(ESC, 0x21, 0, ESC, 0x64, 4); // gulung kertas supaya bisa disobek
  return Uint8Array.from(isi);
}
