import assert from 'node:assert/strict';
import { test } from 'node:test';
import { daftarBackup, GalatDrive, unduhBackup, unggahBackup } from '../src/lib/drive.ts';

// Tiruan kecil Google Drive.
function drive() {
  const file = new Map<string, any>(); let n = 0; const minta: string[] = [];
  const ambil = (async (u: string, o: any = {}) => {
    const url = new URL(u), m = o.method ?? 'GET', id = url.pathname.split('/files/')[1]; minta.push(m + ' ' + url.pathname);
    assert.equal(o.headers.Authorization, 'Bearer T');
    const j = (x: unknown, h = {}) => new Response(JSON.stringify(x), { headers: h });
    if (url.pathname.startsWith('/sesi/')) { file.get(url.pathname.slice(6)).teks = o.body; return j({}); }
    if (m === 'GET' && id) return new Response(file.get(id).teks);
    if (m === 'GET') {
      const q = url.searchParams.get('q')!, induk = /'(.+)' in parents/.exec(q)?.[1];
      return j({ files: [...file.values()].filter((f) => !f.trashed && (induk ? f.parents?.includes(induk) : f.mimeType.endsWith('folder'))).reverse() });
    }
    const isi = JSON.parse(o.body), k = id ?? 'f' + ++n;
    file.set(k, { ...file.get(k), ...isi, id: k });
    return url.pathname.startsWith('/upload') ? j({}, { location: 'https://www.googleapis.com/sesi/' + k }) : j({ id: k });
  }) as unknown as typeof fetch;
  return { file, ambil, minta, backup: () => [...file.values()].filter((f) => !f.mimeType.endsWith('folder')) };
}
const B = { teks: '{"a":1}', tanggal: '2026-12-30', perangkat: 'hp1', toko: "Es 'Teh'" };

test('unggah, perbarui di hari yang sama, dan pisahkan per HP', async () => {
  const d = drive();
  assert.deepEqual(await daftarBackup('T', d.ambil), []);
  await unggahBackup('T', B, d.ambil); await unggahBackup('T', { ...B, teks: '{"a":2}' }, d.ambil);
  assert.equal(d.backup().length, 1); assert.equal(await unduhBackup('T', d.backup()[0].id, d.ambil), '{"a":2}');
  await unggahBackup('T', { ...B, perangkat: 'hp2' }, d.ambil); await unggahBackup('T', { ...B, tanggal: '2026-12-31' }, d.ambil);
  assert.equal((await daftarBackup('T', d.ambil)).length, 3);
  assert.equal([...d.file.values()].filter((f) => f.mimeType.endsWith('folder')).length, 1);
});

test('menyimpan 30 backup terakhir dan tidak menyentuh milik HP lain', async () => {
  const d = drive(); await unggahBackup('T', { ...B, perangkat: 'hp2', tanggal: '2020-01-01' }, d.ambil);
  for (let i = 0; i < 33; i++) await unggahBackup('T', { ...B, tanggal: 'h' + i }, d.ambil);
  const ada = d.backup().filter((f) => !f.trashed);
  assert.equal(ada.filter((f) => f.appProperties.perangkat === 'hp1').length, 30);
  assert.ok(ada.some((f) => f.appProperties.tanggal === 'h32')); assert.ok(!ada.some((f) => f.appProperties.tanggal === 'h0'));
  assert.equal(ada.filter((f) => f.appProperties.perangkat === 'hp2').length, 1);
  assert.ok(!d.minta.some((m) => m.startsWith('DELETE')));
});

test('sebab gagal dikenali', async () => {
  const jawab = (status: number, isi = '') => (async () => new Response(isi, { status })) as unknown as typeof fetch;
  const sebab = async (a: typeof fetch) => { try { await daftarBackup('T', a); return ''; } catch (e) { return (e as GalatDrive).sebab; } };
  assert.equal(await sebab(jawab(401)), 'masuk'); assert.equal(await sebab(jawab(403, 'storageQuotaExceeded')), 'penuh');
  assert.equal(await sebab(jawab(403, 'accessNotConfigured')), 'api'); assert.equal(await sebab(jawab(503)), 'jaringan'); assert.equal(await sebab(jawab(400)), 'lain');
  assert.equal(await sebab((async () => { throw new TypeError('x'); }) as unknown as typeof fetch), 'jaringan');
});
