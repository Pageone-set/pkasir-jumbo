# PageIce

Kasir Android gratis dan offline untuk penjual es teh jumbo. Dibuat oleh PageDev.

- `npx expo start` lalu pindai QR dengan Expo Go: mencoba di HP
- `npm test`: tes hitungan dan database
- `npm run typecheck` dan `npm run lint`: memeriksa kode

| Folder | Isi |
|---|---|
| `src/app` | Layar (Expo Router) |
| `src/lib/data.ts` | Database SQLite dan migrasi |
| `src/lib/hitung.ts`, `nota.ts`, `pdf.ts` | Hitungan, teks nota, dan PDF |
| `src/lib/cadangan.ts`, `drive.ts`, `google.ts`, `otomatis.ts` | Backup, Google Drive, dan pemulihan |
| `src/ui.tsx`, `src/tokens.json` | Komponen dan token design system |

Printer nota: Bluetooth 58 mm (ESC/POS), lewat modul Android di `modules/printer`.
