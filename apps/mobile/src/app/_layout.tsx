import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { usePreferencias, useTokens } from '@taskbot/ui-native';
import { useCallback, useEffect, useMemo, useState } from 'react';

import AppTabs from '@/shared/components/app-tabs';
import { fontesDoApp } from '@/shared/fontes';
import { DEMO_CHILD_ID } from '@/infra/container';
import { PreferenciasDaCrianca } from '@/infra/preferencias-da-crianca';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [fontesProntas, erroNasFontes] = useFonts(fontesDoApp);
  const [perfilPronto, setPerfilPronto] = useState(false);
  const aoCarregarPerfil = useCallback(() => setPerfilPronto(true), []);
  // A splash fica até as fontes e o perfil chegarem: sem isso, o primeiro quadro sai na fonte do
  // sistema e na área errada. Se uma fonte falhar, o texto cai na fonte do sistema e o app segue.
  const pronto = (fontesProntas || !!erroNasFontes) && perfilPronto;

  useEffect(() => {
    if (pronto) void SplashScreen.hideAsync();
  }, [pronto]);

  // A criança vem do acesso (S2-03); até lá, a criança da demonstração
  return (
    <PreferenciasDaCrianca childId={DEMO_CHILD_ID} onPronto={aoCarregarPerfil}>
      {pronto && <Navegacao />}
    </PreferenciasDaCrianca>
  );
}

/** Tema da navegação e da barra de status a partir dos tokens (tema e contraste da criança). */
function Navegacao() {
  const cores = useTokens();
  const { esquema } = usePreferencias();
  const tema = useMemo<Theme>(() => {
    const base = esquema === 'escuro' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: cores.marca, background: cores.fundo, card: cores.superficie, text: cores.texto, border: cores.borda, notification: cores.peca },
    };
  }, [cores, esquema]);

  return (
    <ThemeProvider value={tema}>
      <StatusBar style={esquema === 'escuro' ? 'light' : 'dark'} />
      <AppTabs />
    </ThemeProvider>
  );
}
