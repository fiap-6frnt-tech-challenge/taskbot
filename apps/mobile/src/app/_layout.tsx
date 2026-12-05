import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/shared/components/animated-icon';
import AppTabs from '@/shared/components/app-tabs';
import { fontesDoApp } from '@/shared/fontes';
import { SpikePreferencias } from '@/shared/spike-preferencias';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  // SPIKE C: a splash fica até as fontes carregarem; sem isso o primeiro quadro usa a fonte do sistema
  const [fontesProntas, erro] = useFonts(fontesDoApp);
  if (!fontesProntas && !erro) return null;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SpikePreferencias>
        <AnimatedSplashOverlay />
        <AppTabs />
      </SpikePreferencias>
    </ThemeProvider>
  );
}
