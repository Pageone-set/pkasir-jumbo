// Pratinjau web saja.
const unduh = (isi: string, nama: string, type: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([isi], { type }));
  if (type === 'text/html') a.target = '_blank';
  else a.download = nama;
  a.click();
};
export async function bagikanPdf(html: string, nama: string, _ukuran?: { width: number; height: number }) { unduh(html, nama, 'text/html'); }
export async function cetak(html: string) { unduh(html, 'cetak', 'text/html'); }
export async function bagikanTeks(isi: string, nama: string) { unduh(isi, nama, 'application/json'); }
export function pilihTeks() {
  return new Promise<string | null>((selesai) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.onchange = () => { void (i.files?.[0]?.text() ?? Promise.resolve(null)).then(selesai); };
    i.oncancel = () => selesai(null);
    i.click();
  });
}
