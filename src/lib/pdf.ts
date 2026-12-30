// HTML untuk PDF. Dibuat terpisah dari expo-print supaya bisa diuji.
import type { Harian, Pengeluaran, Ringkas, Shift, Toko } from './data.ts';
import { jam, rp, tanggal, teksSelisih, type Penjualan } from './hitung.ts';

const aman = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const baris = (sel: string[], tag = 'td') => `<tr>${sel.map((x) => `<${tag}>${x}</${tag}>`).join('')}</tr>`;
const tabel = (judul: string, kepala: string[], isi: string[][]) =>
  isi.length ? `<h2>${judul}</h2><table><thead>${baris(kepala, 'th')}</thead><tbody>${isi.map((b) => baris(b)).join('')}</tbody></table>` : '';
const halaman = (gaya: string, isi: string) =>
  `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>
*{box-sizing:border-box;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Roboto,sans-serif;color:#14211B}${gaya}</style></head><body>${isi}</body></html>`;

const GAYA_LAPORAN = `@page{size:A4;margin:12mm 14mm}body{font-size:10.5pt;line-height:1.4}
header{display:flex;align-items:center;gap:12px;padding-bottom:12px;border-bottom:3px solid #00573A}header img{width:52px;height:52px;object-fit:cover;border-radius:10px}
h1{font-size:18pt;line-height:1.2}h2{font-size:12pt;margin:14px 0 2px;break-after:avoid}.k{color:#4A5A52;font-size:9.5pt}.kanan{margin-left:auto;text-align:right}
.besar{display:flex;margin-top:16px;background:#EAF6F0;border-radius:10px;padding:14px 16px}.besar div{flex:1}.besar b{display:block;font-size:17pt;color:#00573A}
table{width:100%;border-collapse:collapse}th{font-size:9.5pt;text-align:left;color:#4A5A52}th,td{padding:4px;border-bottom:1px solid #D3DCD7;vertical-align:top}tr{break-inside:avoid}
th:not(:first-child),td:not(:first-child){text-align:right;font-variant-numeric:tabular-nums}footer{margin-top:14px;color:#4A5A52;font-size:9pt}`;

export interface IsiLaporan {
  toko: Toko; logo: string; r: Ringkas; hari: number; dari: number; kini: number;
  shift: Shift[]; harian: Harian[]; keluar: Pengeluaran[];
}
const selisih = (n: number | null) => (n === null ? '-' : teksSelisih(n));

export function htmlLaporan({ toko, logo, r, hari, dari, kini, shift, harian, keluar }: IsiLaporan) {
  const rentang = hari === 1 ? tanggal(kini) : `${tanggal(dari)} sampai ${tanggal(kini)}`;
  const rincian = [['Uang masuk tunai', rp(r.tunai)], ['Uang masuk QRIS', rp(r.qris)], ['Pengeluaran', rp(r.biaya)]];
  // Modal awal dan kas harian hanya berlaku untuk satu hari tanpa shift.
  if (hari === 1 && !shift.length) rincian.push(['Modal kembalian awal', rp(r.modalAwal)], ['Uang tunai seharusnya', rp(r.laci)], ['Selisih uang tunai', selisih(r.selisihUang)]);
  if (r.cup !== null) rincian.push(['Cup dibawa', String(r.cup)], ['Cup sisa menurut catatan', String(r.sisa)]);
  return halaman(GAYA_LAPORAN, `
<header>${logo ? `<img src="${aman(logo)}" alt="">` : ''}<div><h1>${aman(toko.nama)}</h1><p class="k">${aman(toko.alamat)}</p></div><div class="kanan"><b>Laporan penjualan</b><p class="k">${rentang}</p></div></header>
<section class="besar"><div>Uang masuk<b>${rp(r.total)}</b></div><div>Terjual<b>${r.gelas} gelas</b></div><div>Kira-kira untung<b>${rp(r.untung)}</b></div></section>
${tabel('Rincian', ['Keterangan', 'Jumlah'], rincian)}
${tabel('Shift', ['Penjaga', 'Waktu', 'Modal awal', 'Uang masuk', 'Pengeluaran', 'Selisih'], shift.map((s) => [aman(s.nama), `${tanggal(s.mulai)} ${jam(s.mulai)} - ${s.selesai ? jam(s.selesai) : 'buka'}`, rp(s.modal), rp(s.total), rp(s.biaya), s.selesai ? selisih(s.selisih) : '-']))}
${tabel('Produk terjual', ['Produk', 'Gelas'], r.per.map((p) => [aman(p.nama), String(p.n)]))}
${hari > 1 ? tabel('Per hari', ['Tanggal', 'Uang masuk', 'Pengeluaran'], harian.map((h) => [h.tanggal.split('-').reverse().join('/'), rp(h.total), rp(h.biaya)])) : ''}
${tabel('Pengeluaran', ['Untuk', 'Waktu', 'Jumlah'], keluar.map((k) => [aman(k.ket), `${tanggal(k.waktu)} ${jam(k.waktu)}`, rp(k.jumlah)]))}
<footer>Dibuat ${tanggal(kini)} ${jam(kini)} dengan PageIce. Untung dihitung dari uang masuk dikurangi modal per gelas dan pengeluaran.</footer>`);
}

// Lebar 80 mm (227 titik); tingginya mengikuti jumlah barang.
export const LEBAR_NOTA = 227;
export const tinggiNota = (j: Penjualan, adaLogo: boolean) => 185 + (adaLogo ? 50 : 0) + j.item.length * 42;
export function htmlNota(toko: Toko, logo: string, j: Penjualan) {
  const bayar = j.cara === 'qris' ? [['QRIS', rp(j.total)]] : [['Tunai', rp(j.uang)], ['Kembali', rp(j.uang - j.total)]];
  return halaman(`@page{size:80mm ${Math.ceil((tinggiNota(j, logo !== '') / 72) * 25.4)}mm;margin:0}body{padding:14px;font-size:10pt;line-height:1.4}
.t{text-align:center}.t img{width:44px;height:44px;object-fit:cover;border-radius:8px}h1{font-size:13pt;line-height:1.25}.k{color:#4A5A52;font-size:8.5pt}
table{width:100%;border-collapse:collapse;margin-top:8px;border-top:1px solid #7C8B84}td{padding:4px 0;vertical-align:top}td:last-child{text-align:right;font-variant-numeric:tabular-nums}.total td{font-size:12pt;font-weight:700}.pesan{margin-top:12px}`, `
<div class="t">${logo ? `<img src="${aman(logo)}" alt="">` : ''}<h1>${aman(toko.nama)}</h1><p class="k">${aman(toko.alamat)}</p><p class="k">${tanggal(j.waktu)} ${jam(j.waktu)}, No. ${String(j.id).padStart(4, '0')}</p></div>
<table>${j.item.map((i) => baris([`${aman(i.nama)}<br><span class="k">${i.jumlah} x ${rp(i.harga)}</span>`, rp(i.jumlah * i.harga)])).join('')}</table>
<table><tr class="total"><td>Total</td><td>${rp(j.total)}</td></tr>${bayar.map((b) => baris(b)).join('')}</table>
<p class="t pesan">${aman(toko.pesan)}</p>`);
}
