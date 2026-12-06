import { getMyDay, type DayPeriod } from '@taskbot/domain';
import { spacing } from '@taskbot/design-tokens';
import { Botao, Cartao, Esqueleto, SeloStatus, Texto, useTokens } from '@taskbot/ui-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ALTURA_DAS_ABAS, LARGURA_MAXIMA } from '@/shared/layout';
import { container, DEMO_CHILD_ID } from '@/infra/container';
import { useAsync } from '@/infra/use-async';

const PERIODOS: Record<DayPeriod, string> = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };

/** Meu dia: linha do tempo manhã/tarde/noite com uma atividade em destaque. A tela completa é o S2-10. */
export function MeuDiaScreen() {
  const dia = useAsync(() => getMyDay(container.deps, { childId: DEMO_CHILD_ID }));
  const cores = useTokens();

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {!dia ? (
          <Esqueleto variante="cartao" />
        ) : (
          <>
            <Texto papel="display" accessibilityRole="header">
              Hoje, {dia.child.name}
            </Texto>
            {container.demo && (
              <Texto papel="legenda" cor="textoSuave">
                Modo demonstração
              </Texto>
            )}

            {dia.highlight && (
              <Cartao style={styles.destaque}>
                <Texto papel="legenda" cor="textoSuave">
                  Agora
                </Texto>
                <Texto papel="titulo1">{dia.highlight.task.title}</Texto>
                <Botao tamanho="grande">Começar</Botao>
              </Cartao>
            )}

            {(Object.keys(PERIODOS) as DayPeriod[]).map((periodo) => (
              <View key={periodo} style={styles.periodo}>
                <Texto papel="titulo2" accessibilityRole="header">
                  {PERIODOS[periodo]}
                </Texto>
                {dia.periods[periodo].map(({ task, completion }) => (
                  <View key={task.id} style={styles.item}>
                    <Texto style={styles.titulo}>
                      {task.time ? `${task.time} · ` : ''}
                      {task.title}
                    </Texto>
                    {completion?.status === 'feita' && <SeloStatus status="feita" />}
                    {completion?.status === 'aguardando' && <SeloStatus status="aguardando" />}
                  </View>
                ))}
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, paddingBottom: ALTURA_DAS_ABAS },
  conteudo: { padding: spacing[4], gap: spacing[4], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  destaque: { gap: spacing[2] },
  periodo: { gap: spacing[2] },
  item: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[2] },
  titulo: { flexShrink: 1 },
});
