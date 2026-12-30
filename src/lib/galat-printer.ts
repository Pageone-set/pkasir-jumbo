export interface AlatPrinter { nama: string; alamat: string; printer: boolean }
export type SebabPrinter = 'izin' | 'mati' | 'tanpa' | 'putus' | 'lain';
export class GalatPrinter extends Error {
  sebab: SebabPrinter;
  constructor(sebab: SebabPrinter, pesan = sebab as string) { super(pesan); this.sebab = sebab; }
}
const PESAN: Record<SebabPrinter, string> = {
  izin: 'Izin Bluetooth belum diberikan. Izinkan "Perangkat di sekitar" di setelan aplikasi.',
  mati: 'Bluetooth HP mati. Nyalakan dulu.',
  tanpa: 'HP ini tidak punya Bluetooth.',
  putus: 'Printer tidak tersambung. Nyalakan printer, dekatkan ke HP, lalu coba lagi.',
  lain: 'Nota tidak tercetak. Coba lagi.',
};
export const pesanPrinter = (e: unknown) => PESAN[e instanceof GalatPrinter ? e.sebab : 'lain'];
