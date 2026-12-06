import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2/800ExtraBold';
import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { AtkinsonHyperlegible_400Regular } from '@expo-google-fonts/atkinson-hyperlegible/400Regular';
import { AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible/700Bold';
import type { NomeDeFonte } from '@taskbot/ui-native';
import type { FontSource } from 'expo-font';

/**
 * Um arquivo por peso, com o nome que o `Texto` de @taskbot/ui-native procura (Spike C: no Android,
 * `fontWeight` não escolhe o arquivo). O tipo obriga a registrar todos os nomes da tabela do pacote.
 * Cada peso vem do próprio subcaminho, para o app não levar os pesos que não usa.
 */
export const fontesDoApp: Record<NomeDeFonte, FontSource> = {
  Baloo2_800ExtraBold,
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
  Outfit_400Regular,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
  // OpenDyslexic não está no Google Fonts: OTF atual do site oficial (licença SIL OFL, em assets/fonts).
  // O @fontsource só tem woff/woff2, que o Android não lê.
  OpenDyslexic_400Regular: require('@/assets/fonts/OpenDyslexic-Regular.otf'),
  OpenDyslexic_700Bold: require('@/assets/fonts/OpenDyslexic-Bold.otf'),
};
