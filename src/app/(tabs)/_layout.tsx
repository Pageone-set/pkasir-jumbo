import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChartColumn, CupSoda, Package, Store } from '../../ikon';
import { huruf, W } from '../../ui';

const TAB = [['index', 'Jualan', CupSoda], ['laporan', 'Laporan', ChartColumn], ['produk', 'Produk', Package], ['toko', 'Toko', Store]] as const;

export default function TataTab() {
  const tepi = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarHideOnKeyboard: true, tabBarActiveTintColor: W.aksi, tabBarInactiveTintColor: W.teksKedua, tabBarLabelStyle: huruf('kecil', 700), tabBarAllowFontScaling: false,
      tabBarStyle: { height: 64 + tepi.bottom, paddingTop: 4, backgroundColor: W.permukaan, borderTopColor: W.garis, elevation: 0 },
    }}>
      {TAB.map(([name, title, Ikon]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color }) => <Ikon color={color} size={24} /> }} />)}
    </Tabs>
  );
}
