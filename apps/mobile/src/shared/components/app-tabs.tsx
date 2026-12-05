import { NativeTabs } from 'expo-router/native-tabs';
import { estiloDaFonte, usePreferencias, useTokens } from '@taskbot/ui-native';

/**
 * SPIKE C — barra de abas do Figma ("Barra de abas inferior") com NativeTabs no Android:
 * pílula do item ativo = indicador do Material 3 (indicatorColor), ícones Duotone em
 * `original` (sem tingir) e cores do modo vindas dos tokens.
 */
// Inativa: azulejo pastel + desenho. Ativa: só o desenho, sobre a pílula (como no Figma).
const icones = {
  atelie: {
    meuDia: { default: require('@/assets/images/tabIcons/atelie-meu-dia.png'), selected: require('@/assets/images/tabIcons/atelie-meu-dia-ativo.png') },
    oficina: { default: require('@/assets/images/tabIcons/atelie-oficina.png'), selected: require('@/assets/images/tabIcons/atelie-oficina-ativo.png') },
    loja: { default: require('@/assets/images/tabIcons/atelie-loja.png'), selected: require('@/assets/images/tabIcons/atelie-loja-ativo.png') },
  },
  laboratorio: {
    meuDia: { default: require('@/assets/images/tabIcons/laboratorio-meu-dia.png'), selected: require('@/assets/images/tabIcons/laboratorio-meu-dia-ativo.png') },
    oficina: { default: require('@/assets/images/tabIcons/atelie-oficina.png'), selected: require('@/assets/images/tabIcons/atelie-oficina-ativo.png') },
    loja: { default: require('@/assets/images/tabIcons/atelie-loja.png'), selected: require('@/assets/images/tabIcons/atelie-loja-ativo.png') },
  },
};

export default function AppTabs() {
  const cores = useTokens();
  const { modo } = usePreferencias();
  const conjunto = modo === 'laboratorio' ? icones.laboratorio : icones.atelie;
  const fonte = estiloDaFonte(modo === 'laboratorio' ? 'Outfit' : 'Nunito', 800);

  return (
    <NativeTabs
      backgroundColor={cores.superficie}
      indicatorColor={cores.marcaSuave}
      rippleColor={cores.marcaSuave}
      labelVisibilityMode="labeled"
      labelStyle={{
        default: { color: cores.textoSuave, fontFamily: fonte.fontFamily, fontSize: 12 },
        selected: { color: cores.marca, fontFamily: fonte.fontFamily, fontSize: 12 },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Meu dia</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={conjunto.meuDia} renderingMode="original" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="oficina">
        <NativeTabs.Trigger.Label>Oficina</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={conjunto.oficina} renderingMode="original" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="loja">
        <NativeTabs.Trigger.Label>Loja</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={conjunto.loja} renderingMode="original" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="painel" hidden />
    </NativeTabs>
  );
}
