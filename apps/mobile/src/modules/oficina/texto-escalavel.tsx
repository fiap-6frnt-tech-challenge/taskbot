import { PixelRatio, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Botao, Texto, useTokens, type NivelFonte } from '@taskbot/ui-native';
import { fontScaleSteps } from '@taskbot/design-tokens';

import { useAjustePreferencias } from '@/shared/spike-preferencias';

const niveis: { nivel: NivelFonte; rotulo: string }[] = [
  { nivel: 1, rotulo: 'A' },
  { nivel: 2, rotulo: 'A+' },
  { nivel: 3, rotulo: 'A++' },
  { nivel: 4, rotulo: 'A+++' },
];

/** SPIKE C — texto escalável: nível da preferência × escala do sistema, com as fontes do app. */
export function TextoEscalavel() {
  const cores = useTokens();
  const { fontScale } = useWindowDimensions();
  const { valor, ajustar } = useAjustePreferencias();
  const nivel = valor.nivelFonte ?? 1;

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Texto papel="legenda" cor="textoSuave" testID="escala">
          {`Sistema ${fontScale.toFixed(2)}× (PixelRatio ${PixelRatio.getFontScale().toFixed(2)}) · nível ${fontScaleSteps[nivel]}× · total ${(fontScale * fontScaleSteps[nivel]).toFixed(2)}×`}
        </Texto>

        <View style={styles.linha}>
          {niveis.map(({ nivel: n, rotulo }) => (
            <Botao key={n} tamanho="mini" estilo={n === nivel ? 'primario' : 'neutro'} onPress={() => ajustar({ nivelFonte: n })}>
              {rotulo}
            </Botao>
          ))}
        </View>
        <View style={styles.linha}>
          <Botao tamanho="mini" estilo={valor.fonte === 'dislexia' ? 'primario' : 'neutro'} onPress={() => ajustar({ fonte: valor.fonte === 'dislexia' ? 'padrao' : 'dislexia' })}>
            OpenDyslexic
          </Botao>
          <Botao tamanho="mini" estilo={valor.modo === 'laboratorio' ? 'primario' : 'neutro'} onPress={() => ajustar({ modo: valor.modo === 'laboratorio' ? 'atelie' : 'laboratorio' })}>
            Laboratório
          </Botao>
        </View>

        <View style={[styles.cartao, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
          <Texto papel="titulo1">Arrumar a mochila</Texto>
          <Texto papel="corpo">Tire tudo da mochila, separe o que é de hoje e guarde o estojo.</Texto>
          <Texto papel="legenda" cor="textoSuave">07:25 · 5 min · 3 peças</Texto>
          <Botao tamanho="grande">Começar</Botao>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: 16, gap: 16 },
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // Largura fixa do cartão do Figma (358): mostra se o texto quebra em vez de ser cortado
  cartao: { width: '100%', maxWidth: 358, padding: 20, gap: 12, borderRadius: 26, borderWidth: 2 },
});
