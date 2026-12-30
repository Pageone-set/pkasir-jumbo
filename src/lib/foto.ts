// Foto disimpan sebagai file di HP; database hanya menyimpan nama filenya.
import { Directory, File, Paths } from 'expo-file-system';

const folder = () => new Directory(Paths.document, 'foto');

export const uriFoto = (nama: string) => (nama ? new File(folder(), nama).uri : '');

export async function simpanFoto(uri: string) {
  const d = folder();
  if (!d.exists) d.create({ intermediates: true });
  const nama = `${Date.now()}.jpg`;
  await new File(uri).copy(new File(d, nama));
  return nama;
}

export function hapusFoto(nama: string) {
  if (!nama) return;
  try {
    new File(folder(), nama).delete();
  } catch {
    // File sudah tidak ada: tidak perlu tindakan.
  }
}

export async function dataUri(nama: string) {
  const f = nama ? new File(folder(), nama) : null;
  return f?.exists ? `data:image/jpeg;base64,${await f.base64()}` : '';
}

/* ---------- Untuk backup ---------- */
export async function ambilFoto(nama: string[]) {
  const hasil: Record<string, string> = {};
  for (const n of nama) {
    const f = new File(folder(), n);
    if (n && f.exists) hasil[n] = await f.base64();
  }
  return hasil;
}
export async function tulisFoto(foto: Record<string, string>) {
  const d = folder();
  if (!d.exists) d.create({ intermediates: true });
  for (const [n, isi] of Object.entries(foto)) await new File(d, n).write(isi, { encoding: 'base64' });
}
