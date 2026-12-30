// Ukuran susunan layar. Mode samping dipakai saat landscape: menu di kiri, tombol di panel kanan.
export const BILAH = 108, ISI_MAKS = 720;
const TEPI = 16, SELA = 12, KARTU_HP = 126, KARTU_TABLET = 170;

export const modeSamping = (lebar: number, tinggi: number) => lebar > tinggi && lebar >= 560;
const tablet = (lebar: number, tinggi: number) => Math.min(lebar, tinggi) >= 600;
export const lebarPanel = (lebar: number, tinggi: number) => (tablet(lebar, tinggi) ? 320 : 248);

// Lebar kartu menu: dua kolom di HP portrait, lebih banyak bila layarnya lebih lebar.
export function lebarKartu(lebar: number, tinggi: number, tepi: { left: number; right: number }) {
  const isi = lebar - tepi.left - tepi.right - (modeSamping(lebar, tinggi) ? BILAH + lebarPanel(lebar, tinggi) : 0) - TEPI * 2;
  const kartu = tablet(lebar, tinggi) ? KARTU_TABLET : KARTU_HP;
  const kolom = Math.max(2, Math.floor((isi + SELA) / (kartu + SELA)));
  return Math.floor((isi - SELA * (kolom - 1)) / kolom);
}
