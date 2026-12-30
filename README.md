# P.Kasir Jumbo

Kasir Android gratis dan offline untuk penjual es teh jumbo. Dibuat oleh PageDev.

- `npx expo start` lalu pindai QR dengan Expo Go: mencoba di HP
- `npm test`: tes hitungan dan database
- `npm run typecheck` dan `npm run lint`: memeriksa kode

| Folder | Isi |
|---|---|
| `src/app` | Layar (Expo Router) |
| `src/lib/data.ts` | Database SQLite dan migrasi |
| `src/lib/hitung.ts`, `nota.ts` | Hitungan dan teks nota 32 huruf |
| `src/ui.tsx`, `src/tokens.json` | Komponen dan token design system |

Belum ada: printer Bluetooth, backup Google Drive, build APK lewat GitHub Actions.
