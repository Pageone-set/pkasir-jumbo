import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export class IzinKamera extends Error {}

// Mengembalikan foto yang sudah diperkecil (masih sementara), atau null bila dibatalkan.
export async function pilihFoto(sumber: 'kamera' | 'galeri', sisiMaks: number) {
  if (sumber === 'kamera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new IzinKamera();
  const buka = sumber === 'kamera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const h = await buka({ mediaTypes: ['images'], quality: 1 });
  if (h.canceled) return null;
  const { uri, width, height } = h.assets[0];
  const k = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > sisiMaks) k.resize(width >= height ? { width: sisiMaks } : { height: sisiMaks });
  return (await (await k.renderAsync()).saveAsync({ compress: 0.8, format: SaveFormat.JPEG })).uri;
}
