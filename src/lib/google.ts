// Login Google di Android. Dikenali dari ID paket dan sidik jari kunci APK, jadi tidak ada kunci di kode.
import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { GalatDrive } from './drive';

const IZIN = 'https://www.googleapis.com/auth/drive.file';
let diatur = false;
const atur = () => { if (!diatur) { GoogleSignin.configure({ scopes: [IZIN] }); diatur = true; } };

function terjemah(e: unknown) {
  if (e instanceof GalatDrive) return e;
  if (!isErrorWithCode(e)) return new GalatDrive('lain', String(e));
  if (e.code === '10' || e.code === 'DEVELOPER_ERROR') return new GalatDrive('api', e.message);
  if (e.code === '7' || /network/i.test(e.message)) return new GalatDrive('jaringan', e.message);
  if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return new GalatDrive('play', e.message);
  return new GalatDrive(e.code === statusCodes.SIGN_IN_REQUIRED ? 'masuk' : 'lain', `${e.code} ${e.message}`);
}

// Email akun yang dipilih, atau null bila dibatalkan.
export async function masuk() {
  atur();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const h = await GoogleSignin.signIn();
    if (h.type !== 'success') return null;
    if (!h.data.scopes.includes(IZIN)) {
      await GoogleSignin.signOut();
      throw new GalatDrive('izin');
    }
    return h.data.user.email;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw terjemah(e);
  }
}
export async function keluar() {
  atur();
  await GoogleSignin.signOut().catch(() => null);
}

async function ambilToken() {
  atur();
  try {
    if ((await GoogleSignin.signInSilently()).type !== 'success') throw new GalatDrive('masuk');
    return (await GoogleSignin.getTokens()).accessToken;
  } catch (e) { throw terjemah(e); }
}
// Token yang tersimpan bisa sudah kedaluwarsa: buang, lalu coba sekali lagi.
export async function denganToken<T>(tugas: (token: string) => Promise<T>) {
  const token = await ambilToken();
  try { return await tugas(token); } catch (e) {
    if (!(e instanceof GalatDrive) || e.sebab !== 'masuk') throw e;
    await GoogleSignin.clearCachedAccessToken(token).catch(() => null);
    return tugas(await ambilToken());
  }
}
