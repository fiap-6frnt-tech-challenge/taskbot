import { NativeTabs } from 'expo-router/native-tabs';
import { estiloDaFonte, familiaDoPapel, usePreferencias, useTokens } from '@taskbot/ui-native';
import type { Href } from 'expo-router';
import type { ImageSourcePropType } from 'react-native';

/** Uma aba: `name` é a rota dentro do grupo; `href`, o caminho (usado na web). */
export interface Aba {
  name: string;
  href: Href;
  rotulo: string;
  icone: ImageSourcePropType;
  contador?: number;
}

/**
 * Abas nativas (Spike C) com as cores e a fonte do Design System: pílula do item ativo em
 * `marcaSuave`, rótulo em `marca` (ativo) ou `textoSuave`. Os ícones Duotone das abas, nas variantes
 * com e sem azulejo, ficam para quando as abas da criança e dos pais estiverem completas.
 */
export default function AppTabs({ abas }: { abas: Aba[] }) {
  const cores = useTokens();
  const { modo, fonte } = usePreferencias();
  const { fontFamily } = estiloDaFonte(familiaDoPapel(modo, { family: 'body' }, fonte), 800);
  const rotulo = { fontFamily, fontSize: 12 };

  return (
    <NativeTabs
      backgroundColor={cores.superficie}
      indicatorColor={cores.marcaSuave}
      rippleColor={cores.marcaSuave}
      iconColor={{ default: cores.textoSuave, selected: cores.marca }}
      labelVisibilityMode="labeled"
      labelStyle={{ default: { ...rotulo, color: cores.textoSuave }, selected: { ...rotulo, color: cores.marca } }}
      badgeBackgroundColor={cores.marca}
      badgeTextColor={cores.sobreMarca}>
      {abas.map((aba) => (
        <NativeTabs.Trigger key={aba.name} name={aba.name}>
          <NativeTabs.Trigger.Label>{aba.rotulo}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={aba.icone} renderingMode="template" />
          {aba.contador !== undefined && aba.contador > 0 && <NativeTabs.Trigger.Badge>{String(aba.contador)}</NativeTabs.Trigger.Badge>}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
