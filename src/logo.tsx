import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import { W } from './ui';

// Bentuk yang sama dengan kasir/design/build.mjs.
const GELAS = 'M20 29h56a4.5 4.5 0 0 1 0 9H20a4.5 4.5 0 0 1 0-9Z M26 42h44a3 3 0 0 1 3 3.3l-4.4 40A9 9 0 0 1 59.7 93H36.3a9 9 0 0 1-8.9-7.7L23 45.3A3 3 0 0 1 26 42Z';
const CENTANG = 'M37 65 45 74 62 7';

export const Logo = ({ ukuran }: { ukuran: number }) => (
  <Svg width={ukuran} height={ukuran} viewBox="0 0 96 96" accessibilityLabel="Logo P.Kasir Jumbo">
    <Defs><ClipPath id="gelas"><Path d={GELAS} /></ClipPath></Defs>
    <G fill="none" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
      <Path d={CENTANG} stroke={W.sorot} />
      <Path d={GELAS} fill={W.aksi} />
      <Path d={CENTANG} stroke="#FFFFFF" clipPath="url(#gelas)" />
    </G>
  </Svg>
);
