import { DarkTheme, DefaultTheme, ThemeProvider, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { usePreferencias, useTokens } from '@taskbot/ui-native';
import { useMemo, type ReactNode } from 'react';

/** Tema da navegação e da barra de status a partir dos tokens (o padrão, ou o tema e o contraste da criança). */
export function TemaDaNavegacao({ children }: { children: ReactNode }) {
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
      {children}
    </ThemeProvider>
  );
}
