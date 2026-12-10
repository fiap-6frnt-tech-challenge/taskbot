import { getWeekBoard } from '@taskbot/domain';
import { spacing } from '@taskbot/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { Botao, Cartao, Esqueleto, PREFERENCIAS_PADRAO, ProvedorDePreferencias, Texto, useTokens } from '@taskbot/ui-native';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ALTURA_DAS_ABAS, LARGURA_MAXIMA } from '@/shared/layout';
import { container } from '@/infra/container';
import { useFamiliaDaSessao, useSessao } from '@/infra/sessao';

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
  const familyId = useFamiliaDaSessao();
  const { data: semana } = useQuery({ queryKey: ['semana', familyId], queryFn: () => getWeekBoard(container.deps, { familyId }) });
  const { entregarParaCrianca } = useSessao();
  const [entregando, setEntregando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const cores = useTokens();

  async function entregar() {
    setEntregando(true);
    setFalhou(false);
    // Deu certo: a guarda leva a "Quem vai usar?" e esta tela sai
    if (!(await entregarParaCrianca())) {
      setFalhou(true);
      setEntregando(false);
    }
  }

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Texto papel="display" accessibilityRole="header">
          Como está a semana
        </Texto>
        {/* O token do responsável sai do aparelho; a criança entra pelo perfil e pelo PIN (ADR-003) */}
        <Botao estilo="suave" carregando={entregando} onPress={() => void entregar()} style={styles.entregar}>
          {entregando ? 'Entregando…' : 'Entregar para a criança'}
        </Botao>
        {falhou && (
          <Texto cor="erro" accessibilityLiveRegion="polite">
            Não conseguimos falar com o servidor agora. Tente de novo daqui a pouco.
          </Texto>
        )}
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
  entregar: { alignSelf: 'flex-start' },
});
