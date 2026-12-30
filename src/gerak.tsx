// Gerakan kecil saat disentuh. Semua berhenti bila "Hapus animasi" menyala di setelan HP.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

const asli = Platform.OS !== 'web'; // web hanya untuk uji
let diam = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { diam = v; }, () => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { diam = v; });

const pegas = (nilai: Animated.Value, toValue: number, speed: number, bounciness: number) => {
  if (diam) nilai.setValue(toValue);
  else Animated.spring(nilai, { toValue, speed, bounciness, useNativeDriver: asli }).start();
};

const PressableGerak = Animated.createAnimatedComponent(Pressable);
type PropsTekan = Omit<PressableProps, 'style' | 'children' | 'onPressIn' | 'onPressOut'> & {
  style?: StyleProp<ViewStyle> | ((ditekan: boolean) => StyleProp<ViewStyle>); kecil?: number; children: ReactNode;
};
// Tombol yang mengecil saat ditekan lalu memantul kembali.
export function Tekan({ style, kecil = 0.96, children, ...p }: PropsTekan) {
  const [skala] = useState(() => new Animated.Value(1)), [ditekan, aturDitekan] = useState(false);
  return (
    <PressableGerak {...p} onPressIn={() => { aturDitekan(true); pegas(skala, kecil, 60, 0); }} onPressOut={() => { aturDitekan(false); pegas(skala, 1, 24, 10); }}
      style={[typeof style === 'function' ? style(ditekan) : style, { transform: [{ scale: skala }] }]}>{children}</PressableGerak>
  );
}

// Berdenyut setiap nilainya berubah. "muncul" membuatnya membesar dari kecil saat pertama tampil.
export function Denyut({ nilai, dari = 1.15, muncul, naikSaja, style, children }: {
  nilai: number; dari?: number; muncul?: boolean; naikSaja?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode;
}) {
  const [skala] = useState(() => new Animated.Value(muncul && !diam ? 0.5 : 1));
  const lama = useRef<number | null>(null);
  useEffect(() => {
    const awal = lama.current;
    lama.current = nilai;
    if (awal === null ? !muncul : awal === nilai || (naikSaja && nilai < awal)) return;
    if (awal !== null && !diam) skala.setValue(dari);
    pegas(skala, 1, 16, 12);
  }, [nilai, dari, muncul, naikSaja, skala]);
  return <Animated.View style={[style, { transform: [{ scale: skala }] }]}>{children}</Animated.View>;
}

// Naik sedikit sambil muncul, untuk lembar pilihan dari bawah.
export function Naik({ jarak = 48, style, children }: { jarak?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [y] = useState(() => new Animated.Value(diam ? 0 : jarak));
  useEffect(() => { pegas(y, 0, 18, 4); }, [y]);
  return <Animated.View style={[style, { transform: [{ translateY: y }] }]}>{children}</Animated.View>;
}
