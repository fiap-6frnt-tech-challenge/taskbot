import {
  Baloo2_400Regular,
  Baloo2_500Medium,
  Baloo2_600SemiBold,
  Baloo2_700Bold,
  Baloo2_800ExtraBold,
} from '@expo-google-fonts/baloo-2';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';

/**
 * SPIKE C — um nome por peso (Android não escolhe o peso de uma família carregada em tempo de
 * execução). Os nomes batem com `estiloDaFonte` de @taskbot/ui-native.
 */
export const fontesDoApp = {
  Baloo2_400Regular,
  Baloo2_500Medium,
  Baloo2_600SemiBold,
  Baloo2_700Bold,
  Baloo2_800ExtraBold,
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  // OpenDyslexic não está no Google Fonts: OTF local (o @fontsource só tem woff/woff2, que o Android não lê)
  OpenDyslexic_400Regular: require('@/assets/fonts/OpenDyslexic-Regular.otf'),
  OpenDyslexic_700Bold: require('@/assets/fonts/OpenDyslexic-Bold.otf'),
};
