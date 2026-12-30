// Pratinjau web saja: login Google hanya ada di Android. `ujiGoogle` diisi saat menguji alur di browser.
import { GalatDrive } from './drive';

const uji = () => (globalThis as { ujiGoogle?: string }).ujiGoogle;
export async function masuk(): Promise<string | null> {
  const email = uji();
  if (!email) throw new GalatDrive('play');
  return email;
}
export async function keluar() {}
export async function denganToken<T>(tugas: (token: string) => Promise<T>) {
  if (!uji()) throw new GalatDrive('masuk');
  return tugas('token-uji');
}
