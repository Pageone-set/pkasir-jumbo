import { Share } from 'react-native';

// Tiga tanda ` membuat WhatsApp memakai huruf berjarak sama, sehingga kolom nota tetap lurus.
export async function bagikan(teks: string) {
  try {
    await Share.share({ message: '```' + teks + '```' });
  } catch {
    // Ditutup pengguna atau tidak didukung: penjualan tetap tersimpan.
  }
}
