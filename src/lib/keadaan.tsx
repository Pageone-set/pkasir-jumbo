import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { bacaProduk, bacaToko, type Db, type Toko } from './data';
import type { Keranjang, Produk } from './hitung';
import { cadangkanKeDrive } from './otomatis';

interface Kasir {
  db: Db;
  toko: Toko;
  produk: Produk[];
  keranjang: Keranjang;
  aturKeranjang: (k: Keranjang) => void;
  ubahJumlah: (id: number, selisih: number) => void;
  versi: number;
  segarkan: () => Promise<void>;
  cadangkan: (paksa: boolean) => Promise<void>;
}
const Konteks = createContext<Kasir | null>(null);
export function useKasir() {
  const k = useContext(Konteks);
  if (!k) throw new Error('useKasir dipakai di luar Penyedia');
  return k;
}

export function Penyedia({ children }: { children: ReactNode }) {
  const db: Db = useSQLiteContext();
  const [isi, aturIsi] = useState<{ toko: Toko; produk: Produk[]; versi: number } | null>(null);
  const [keranjang, aturKeranjang] = useState<Keranjang>({});

  const segarkan = useCallback(async () => {
    const [toko, produk] = [await bacaToko(db), await bacaProduk(db)];
    aturIsi((lama) => ({ toko, produk, versi: (lama?.versi ?? 0) + 1 }));
  }, [db]);
  const cadangkan = useCallback(async (paksa: boolean) => {
    if (await cadangkanKeDrive(db, paksa)) await segarkan();
  }, [db, segarkan]);
  const ubahJumlah = useCallback((id: number, selisih: number) => {
    aturKeranjang(({ [id]: n = 0, ...lain }) => (n + selisih > 0 ? { ...lain, [id]: n + selisih } : lain));
  }, []);

  useEffect(() => {
    const buka = () => { void segarkan().then(() => cadangkan(false)); };
    buka();
    // Aplikasi bisa dibuka lagi di hari berikutnya: hitung ulang "hari ini".
    const l = AppState.addEventListener('change', (s) => { if (s === 'active') buka(); });
    return () => l.remove();
  }, [segarkan, cadangkan]);

  if (!isi) return null;
  return <Konteks.Provider value={{ db, ...isi, keranjang, aturKeranjang, ubahJumlah, segarkan, cadangkan }}>{children}</Konteks.Provider>;
}

// Membaca ulang saat layar dibuka dan setiap kali data berubah. `baca` harus stabil (useCallback).
export function useBaca<T>(baca: (db: Db) => Promise<T>) {
  const { db, versi } = useKasir();
  const [nilai, aturNilai] = useState<T | null>(null);
  useFocusEffect(useCallback(() => {
    let hidup = true;
    void baca(db).then((n) => { if (hidup) aturNilai(n); });
    return () => { hidup = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- versi memicu baca ulang
  }, [db, versi, baca]));
  return nilai;
}
