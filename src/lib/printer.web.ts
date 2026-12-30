// Pratinjau web saja: Bluetooth hanya ada di Android. `ujiPrinter` diisi saat menguji alur di browser.
import { GalatPrinter, type AlatPrinter, type SebabPrinter } from './galat-printer';

interface Uji { alat: AlatPrinter[]; gagal?: SebabPrinter; cetak: Uint8Array[] }
function uji() {
  const u = (globalThis as { ujiPrinter?: Uji }).ujiPrinter;
  if (!u) throw new GalatPrinter('tanpa');
  if (u.gagal) throw new GalatPrinter(u.gagal);
  return u;
}
export const daftarPrinter = async () => uji().alat;
export const kirimKePrinter = async (_alamat: string, data: Uint8Array) => { uji().cetak.push(data); };
export const bukaSetelanBluetooth = async () => {};
