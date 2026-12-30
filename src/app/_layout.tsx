import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { siapkan } from '../lib/data';
import { Penyedia, useKasir } from '../lib/keadaan';
import { W } from '../ui';

void SplashScreen.preventAutoHideAsync();

function Navigasi() {
  const siap = useKasir().toko.nama !== '';
  useEffect(() => { void SplashScreen.hideAsync(); }, []);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: W.latar } }}>
      <Stack.Protected guard={!siap}><Stack.Screen name="mulai" /></Stack.Protected>
      <Stack.Protected guard={siap}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="bayar" />
        <Stack.Screen name="selesai/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="tutup" />
        <Stack.Screen name="riwayat" />
        <Stack.Screen name="ubah" />
        <Stack.Screen name="profil" />
        <Stack.Screen name="qris" />
        <Stack.Screen name="printer" />
      </Stack.Protected>
      <Stack.Screen name="backup" />
    </Stack>
  );
}

export default function Akar() {
  const [siap, gagal] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  if (!siap && !gagal) return null;
  return (
    <SQLiteProvider databaseName="pkasir.db" onInit={siapkan}>
      <StatusBar style="dark" />
      <Penyedia><Navigasi /></Penyedia>
    </SQLiteProvider>
  );
}
