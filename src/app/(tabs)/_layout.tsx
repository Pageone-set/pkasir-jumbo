import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChartColumn, CupSoda, Package, Store } from '../../ikon';
import { Denyut } from '../../gerak';
import { BILAH } from '../../lib/tata';
import { huruf, useSamping, W } from '../../ui';

const TAB = [['index', 'Jualan', CupSoda], ['laporan', 'Laporan', ChartColumn], ['produk', 'Produk', Package], ['toko', 'Toko', Store]] as const;

export default function TataTab() {
  const tepi = useSafeAreaInsets(), samping = useSamping();
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarHideOnKeyboard: !samping, tabBarPosition: samping ? 'left' : 'bottom', tabBarVariant: samping ? 'material' : 'uikit', tabBarLabelPosition: 'below-icon', tabBarActiveBackgroundColor: samping ? W.terpilih : undefined, tabBarActiveTintColor: W.aksi, tabBarInactiveTintColor: W.teksKedua, tabBarLabelStyle: huruf('kecil', 700), tabBarAllowFontScaling: false,
      tabBarItemStyle: samping ? { paddingHorizontal: 0, marginHorizontal: 0 } : undefined,
      tabBarStyle: samping ? { width: BILAH + tepi.left, minWidth: 0, backgroundColor: W.latar, borderRightColor: W.garis, elevation: 0 }
        : { height: 64 + tepi.bottom, paddingTop: 4, backgroundColor: W.latar, borderTopColor: W.garis, elevation: 0 },
    }}>
      {TAB.map(([name, title, Ikon]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, focused }) => <Denyut nilai={Number(focused)} naikSaja dari={1.25}><Ikon color={color} size={24} /></Denyut> }} />)}
    </Tabs>
  );
}
