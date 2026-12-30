// Logika murni: tanpa React dan tanpa database, supaya mudah diuji.
export type Cara = 'tunai' | 'qris';

export interface Produk {
  id: number;
  nama: string;
  harga: number;
  modal: number;
  warna: string;
  foto: string;
  habis: number;
}

export interface Item {
  produkId: number;
  nama: string;
  harga: number;
  modal: number;
  jumlah: number;
}

export interface Penjualan {
  id: number;
  waktu: number;
  total: number;
  cara: Cara;
  uang: number;
  batal: number;
  item: Item[];
}

export type Keranjang = Record<number, number>;

export const WARNA = ['#A8480F', '#E0A018', '#C98B5E', '#D9506B', '#5C9A3A', '#5B3423'];

// Tidak memakai Intl supaya hasilnya sama di semua HP.
export const ribu = (n: number) =>
  (n < 0 ? '-' : '') + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const rp = (n: number) => (n < 0 ? '-Rp' : 'Rp') + ribu(Math.abs(n));
export const teksSelisih = (n: number) => (n === 0 ? 'Cocok' : n < 0 ? `Kurang ${rp(-n)}` : `Lebih ${rp(n)}`);
export const angka = (s: string) => Number(s.replace(/\D/g, '').slice(0, 9)) || 0;
export const adaAngka = (s: string) => /\d/.test(s);

const dua = (n: number) => String(n).padStart(2, '0');
export const tanggal = (t: number) => {
  const d = new Date(t);
  return `${dua(d.getDate())}/${dua(d.getMonth() + 1)}/${d.getFullYear()}`;
};
export const jam = (t: number) => {
  const d = new Date(t);
  return `${dua(d.getHours())}.${dua(d.getMinutes())}`;
};
export const kunciHari = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
};
// Awal hari pertama dari rentang `hari` terakhir, termasuk hari ini.
export const awalRentang = (hari: number, kini: number) => {
  const d = new Date(kini);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (hari - 1));
  return d.getTime();
};

export const totalItem = (item: Item[]) => item.reduce((n, i) => n + i.jumlah * i.harga, 0);
export const jumlahGelas = (item: Item[]) => item.reduce((n, i) => n + i.jumlah, 0);

export const isiKeranjang = (produk: Produk[], keranjang: Keranjang): Item[] =>
  produk
    .filter((p) => !p.habis && keranjang[p.id] > 0)
    .map((p) => ({ produkId: p.id, nama: p.nama, harga: p.harga, modal: p.modal, jumlah: keranjang[p.id] }));

// Semua kata harus ada di nama, urutannya bebas: "jumbo teh" menemukan "Es Teh Jumbo".
export const cariProduk = (produk: Produk[], kata: string) => {
  const bagian = kata.toLowerCase().split(/\s+/).filter(Boolean);
  return produk.filter((p) => bagian.every((b) => p.nama.toLowerCase().includes(b)));
};

// Uang yang mungkin diberikan pembeli, di atas total.
export const pecahan = (total: number) =>
  [...new Set([5000, 10000, 20000, 50000, 100000].map((k) => Math.ceil(total / k) * k))]
    .filter((n) => n > total)
    .sort((a, b) => a - b);
