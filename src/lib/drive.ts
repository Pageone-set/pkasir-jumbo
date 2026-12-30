// Google Drive REST. Izin drive.file: hanya file yang dibuat aplikasi ini yang bisa dilihat.
const API = 'https://www.googleapis.com/drive/v3/files';
const UNGGAH = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER = 'PageIce Backup';
const JENIS_FOLDER = 'application/vnd.google-apps.folder';
const SIMPAN = 30; // jumlah backup harian per HP yang disimpan
const BATAS_MS = 120_000;

export interface FileDrive { id: string; name: string; modifiedTime: string; size?: string; appProperties?: { perangkat?: string; tanggal?: string } }
export type SebabGagal = 'masuk' | 'izin' | 'play' | 'penuh' | 'api' | 'jaringan' | 'lain';
export class GalatDrive extends Error {
  sebab: SebabGagal;
  constructor(sebab: SebabGagal, pesan = sebab as string) { super(pesan); this.sebab = sebab; }
}

type Ambil = typeof fetch;
async function minta(ambil: Ambil, token: string, url: string, opsi: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
  const henti = new AbortController(), t = setTimeout(() => henti.abort(), BATAS_MS);
  let r: Response;
  try {
    r = await ambil(url, { ...opsi, headers: { ...opsi.headers, Authorization: `Bearer ${token}` }, signal: henti.signal });
  } catch {
    throw new GalatDrive('jaringan');
  } finally { clearTimeout(t); }
  if (r.ok) return r;
  const isi = await r.text().catch(() => '');
  if (r.status === 401) throw new GalatDrive('masuk');
  if (isi.includes('storageQuotaExceeded')) throw new GalatDrive('penuh');
  if (/accessNotConfigured|SERVICE_DISABLED/.test(isi)) throw new GalatDrive('api');
  if (/insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT/.test(isi)) throw new GalatDrive('masuk');
  throw new GalatDrive(r.status >= 500 || r.status === 429 ? 'jaringan' : 'lain', `Drive ${r.status}`);
}
const JSON_ISI = { 'Content-Type': 'application/json; charset=UTF-8' };
const cari = async (ambil: Ambil, token: string, q: string) => {
  const p = new URLSearchParams({ q, fields: 'files(id,name,modifiedTime,size,appProperties)', orderBy: 'modifiedTime desc', pageSize: '200', spaces: 'drive' });
  return ((await (await minta(ambil, token, `${API}?${p.toString()}`)).json()) as { files: FileDrive[] }).files;
};
const cariFolder = async (ambil: Ambil, token: string) =>
  (await cari(ambil, token, `name = '${FOLDER}' and mimeType = '${JENIS_FOLDER}' and trashed = false`))[0]?.id;
const isiFolder = (ambil: Ambil, token: string, folder: string) => cari(ambil, token, `'${folder}' in parents and trashed = false`);

export async function daftarBackup(token: string, ambil: Ambil = fetch) {
  const folder = await cariFolder(ambil, token);
  return folder ? isiFolder(ambil, token, folder) : [];
}
export const unduhBackup = async (token: string, id: string, ambil: Ambil = fetch) =>
  (await minta(ambil, token, `${API}/${encodeURIComponent(id)}?alt=media`)).text();

// Satu file per HP per hari: unggahan kedua di hari yang sama memperbarui file tadi.
export async function unggahBackup(token: string, b: { teks: string; tanggal: string; perangkat: string; toko: string }, ambil: Ambil = fetch) {
  let folder = await cariFolder(ambil, token);
  if (!folder) {
    const r = await minta(ambil, token, `${API}?fields=id`, { method: 'POST', headers: JSON_ISI, body: JSON.stringify({ name: FOLDER, mimeType: JENIS_FOLDER }) });
    folder = ((await r.json()) as { id: string }).id;
  }
  const milikku = (await isiFolder(ambil, token, folder)).filter((f) => f.appProperties?.perangkat === b.perangkat);
  const hariIni = milikku.find((f) => f.appProperties?.tanggal === b.tanggal);
  const info = { name: `PageIce ${b.tanggal} ${b.toko}.json`, mimeType: 'application/json', appProperties: { perangkat: b.perangkat, tanggal: b.tanggal }, ...(hariIni ? {} : { parents: [folder] }) };
  // Unggahan bertahap, karena foto bisa membuat file lebih dari 5 MB. File lama baru terganti setelah unggahan selesai.
  const sesi = await minta(ambil, token, `${UNGGAH}${hariIni ? `/${hariIni.id}` : ''}?uploadType=resumable&fields=id`, { method: hariIni ? 'PATCH' : 'POST', headers: { ...JSON_ISI, 'X-Upload-Content-Type': 'application/json' }, body: JSON.stringify(info) });
  const tujuan = sesi.headers.get('location');
  if (!tujuan) throw new GalatDrive('lain', 'Sesi unggah tidak ada');
  await minta(ambil, token, tujuan, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: b.teks });
  // Yang lama dipindah ke sampah Drive, bukan dihapus permanen. Gagal di sini tidak membatalkan backup.
  const lama = milikku.filter((f) => f.id !== hariIni?.id).slice(SIMPAN - 1);
  for (const f of lama) await minta(ambil, token, `${API}/${f.id}`, { method: 'PATCH', headers: JSON_ISI, body: JSON.stringify({ trashed: true }) }).catch(() => undefined);
}
