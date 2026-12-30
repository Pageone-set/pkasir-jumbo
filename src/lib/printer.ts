// Printer nota Bluetooth di Android, lewat modul di modules/printer.
import { requireNativeModule } from 'expo';
import { Linking, PermissionsAndroid, Platform } from 'react-native';
import { GalatPrinter, type AlatPrinter, type SebabPrinter } from './galat-printer';

interface Modul { daftar(): Promise<AlatPrinter[]>; kirim(alamat: string, data: Uint8Array): Promise<void> }
const SEBAB: Record<string, SebabPrinter> = { IZIN: 'izin', BLUETOOTH_MATI: 'mati', TANPA_BLUETOOTH: 'tanpa', TIDAK_TERSAMBUNG: 'putus' };

async function jalankan<T>(tugas: (m: Modul) => Promise<T>) {
  // Android 12 ke atas meminta izin untuk memakai perangkat yang sudah dipasangkan.
  if (Number(Platform.Version) >= 31) {
    const izin = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
    if (izin !== PermissionsAndroid.RESULTS.GRANTED) throw new GalatPrinter('izin');
  }
  try { return await tugas(requireNativeModule<Modul>('PageIcePrinter')); } catch (e) {
    throw new GalatPrinter(SEBAB[(e as { code?: string }).code ?? ''] ?? 'lain', String(e));
  }
}
export const daftarPrinter = () => jalankan((m) => m.daftar());
export const kirimKePrinter = (alamat: string, data: Uint8Array) => jalankan((m) => m.kirim(alamat, data));
export const bukaSetelanBluetooth = () => Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
