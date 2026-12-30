// Pratinjau web saja: gambar disimpan sebagai data URL di database.
export const uriFoto = (nama: string) => nama;
export async function simpanFoto(uri: string) {
  const b = await (await fetch(uri)).blob();
  return new Promise<string>((selesai, gagal) => {
    const r = new FileReader();
    r.onload = () => selesai(String(r.result));
    r.onerror = () => gagal(r.error);
    r.readAsDataURL(b);
  });
}
export function hapusFoto(_nama: string) {}
export const dataUri = async (nama: string) => nama;
export const ambilFoto = async (_nama: string[]): Promise<Record<string, string>> => ({});
export async function tulisFoto(_foto: Record<string, string>) {}
