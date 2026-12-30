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
