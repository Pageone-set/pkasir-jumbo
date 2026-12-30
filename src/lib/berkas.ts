import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const bagikan = (f: File, mimeType: string) => Sharing.shareAsync(f.uri, { mimeType, dialogTitle: f.name });

export async function bagikanPdf(html: string, nama: string, ukuran: { width: number; height: number } = { width: 595, height: 842 }) {
  const { uri } = await Print.printToFileAsync({ html, ...ukuran });
  const f = new File(Paths.cache, nama);
  await new File(uri).copy(f, { overwrite: true });
  await bagikan(f, 'application/pdf');
}
export const cetak = (html: string) => Print.printAsync({ html });

export async function bagikanTeks(isi: string, nama: string) {
  const f = new File(Paths.cache, nama);
  await f.write(isi);
  await bagikan(f, 'application/json');
}
// Null bila dibatalkan. Jenis file tidak dibatasi karena Drive sering tidak mengenali JSON.
export async function pilihTeks() {
  const h = await File.pickFileAsync({ mimeTypes: '*/*' });
  return h.canceled ? null : h.result.text();
}
