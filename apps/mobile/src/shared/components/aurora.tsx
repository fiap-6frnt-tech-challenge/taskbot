import { usePreferencias, useTokens } from '@taskbot/ui-native';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Figma, Fundos: a aurora do Laboratório some no modo simples, no alto contraste e no baixo estímulo. */
export function Aurora({ simples }: { simples: boolean }) {
  const cores = useTokens();
  const { modo, contraste, baixoEstimulo } = usePreferencias();
  if (modo !== 'laboratorio' || simples || contraste === 'alto' || baixoEstimulo) return null;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height={500}>
        <Defs>
          <RadialGradient id="aurora" cx="50%" cy="15%" rx="60%" ry="60%">
            <Stop offset="0" stopColor={cores.pecaSuave} stopOpacity="0.8" />
            <Stop offset="1" stopColor={cores.fundo} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#aurora)" />
      </Svg>
    </View>
  );
}
