import { getWeekBoard } from '@taskbot/domain';
import { spacing } from '@taskbot/design-tokens';
import { Cartao, Esqueleto, PREFERENCIAS_PADRAO, ProvedorDePreferencias, Texto, useTokens } from '@taskbot/ui-native';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ALTURA_DAS_ABAS, LARGURA_MAXIMA } from '@/shared/layout';
import { container, DEMO_FAMILY_ID } from '@/infra/container';
import { useAsync } from '@/infra/use-async';

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** Painel da semana: feito, aguardando e pendente por filho e por dia. A versão compacta é o S2-04. */
export function PainelScreen() {
  // Área dos responsáveis: não usa as preferências de acessibilidade da criança
  return (
    <ProvedorDePreferencias valor={PREFERENCIAS_PADRAO}>
      <Painel />
    </ProvedorDePreferencias>
  );
}

function Painel() {
  const semana = useAsync(() => getWeekBoard(container.deps, { familyId: DEMO_FAMILY_ID }));
  const cores = useTokens();

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Texto papel="display" accessibilityRole="header">
          Como está a semana
        </Texto>
        {!semana && <Esqueleto />}
        {semana?.map((filho) => (
          <Cartao key={filho.childId} style={styles.cartao}>
            <Texto papel="titulo2" accessibilityRole="header">
              {filho.name}
            </Texto>
            {filho.days.map((d, i) => (
              <Texto key={d.date} papel="legenda" cor="textoSuave">
                {DIAS[i]}: {d.feito} feito · {d.aguardando} aguardando · {d.pendente} pendente · {d.naoRealizada} não realizada
              </Texto>
            ))}
          </Cartao>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, paddingBottom: ALTURA_DAS_ABAS },
  conteudo: { padding: spacing[4], gap: spacing[4], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  cartao: { gap: spacing[1] },
});
