import { NativeTabs } from 'expo-router/native-tabs';
import { estiloDaFonte, familiaDoPapel, usePreferencias, useTokens } from '@taskbot/ui-native';

/**
 * Abas nativas (Spike C) com as cores e a fonte do Design System: pílula do item ativo em
 * `marcaSuave`, rótulo em `marca` (ativo) ou `textoSuave`. Os ícones Duotone das abas, nas variantes
 * com e sem azulejo, entram no S2-03.
 */
export default function AppTabs() {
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
      labelStyle={{ default: { ...rotulo, color: cores.textoSuave }, selected: { ...rotulo, color: cores.marca } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Meu dia</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/home.png')} renderingMode="template" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="painel">
        <NativeTabs.Trigger.Label>Painel</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/painel.png')} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
