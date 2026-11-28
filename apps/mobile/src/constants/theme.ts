import '@/global.css';

import { Platform } from 'react-native';
import { colors } from '@taskbot/design-tokens';

// Cores vindas do pacote compartilhado de design tokens (mesma paleta da web e do Figma)
export const Colors = {
  light: {
    text: colors.claro.texto,
    background: colors.claro.fundo,
    backgroundElement: colors.claro.superficie,
    backgroundSelected: colors.claro.marcaSuave,
    textSecondary: colors.claro.textoSuave,
    primary: colors.claro.marca,
    onPrimary: colors.claro.sobreMarca,
  },
  dark: {
    text: colors.escuro.texto,
    background: colors.escuro.fundo,
    backgroundElement: colors.escuro.superficie,
    backgroundSelected: colors.escuro.marcaSuave,
    textSecondary: colors.escuro.textoSuave,
    primary: colors.escuro.marca,
    onPrimary: colors.escuro.sobreMarca,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
