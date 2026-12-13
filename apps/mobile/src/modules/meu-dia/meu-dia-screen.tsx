import type { DayPeriod, SchoolEvent } from '@taskbot/domain';
import { pillRadius, spacing } from '@taskbot/design-tokens';
import { Botao, Cartao, Esqueleto, Icone, Mascote, SeloStatus, Texto, useTokens } from '@taskbot/ui-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ALTURA_DAS_ABAS, LARGURA_MAXIMA } from '@/shared/layout';
import { container } from '@/infra/container';
import { useMeuDia } from '@/infra/preferencias-da-crianca';
import { useCriancaDaSessao, useSessao } from '@/infra/sessao';
import { diaCurto, TIPOS_DE_COMPROMISSO } from '@/shared/textos';

const PERIODOS: Record<DayPeriod, string> = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };

/** Meu dia: linha do tempo manhã/tarde/noite com uma atividade em destaque. A tela completa é o S2-10. */
export function MeuDiaScreen() {
  const { data: dia } = useMeuDia(useCriancaDaSessao());
  const { trocarDePerfil } = useSessao();
  const cores = useTokens();

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {!dia ? (
          <Esqueleto variante="cartao" />
        ) : (
          <>
            <View style={styles.topo}>
              <Texto papel="display" accessibilityRole="header" style={styles.titulo}>
                Hoje, {dia.child.name}
              </Texto>
              {/* Trocar de perfil segurando o avatar (ADR-003); no leitor de tela, um toque duplo basta */}
              <Pressable
                onLongPress={() => void trocarDePerfil()}
                accessibilityRole="button"
                accessibilityLabel="Trocar de perfil"
                accessibilityHint="Volta para Quem vai usar"
                accessibilityActions={[{ name: 'activate' }]}
                onAccessibilityAction={() => void trocarDePerfil()}
                style={[styles.avatar, { backgroundColor: cores.marcaSuave }]}>
                <Mascote expressao="feliz" tamanho={44} nome={dia.child.robotName} cor={dia.child.robotColor} />
              </Pressable>
            </View>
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

            {dia.schoolEvents.length > 0 && <DaEscola compromissos={dia.schoolEvents} hoje={dia.date} />}

            {(Object.keys(PERIODOS) as DayPeriod[]).map((periodo) => (
              <View key={periodo} style={styles.periodo}>
                <Texto papel="titulo2" accessibilityRole="header">
                  {PERIODOS[periodo]}
                </Texto>
                {dia.periods[periodo].map(({ task, situation }) => (
                  <View key={task.id} style={styles.item}>
                    <Texto style={styles.titulo}>
                      {task.time ? `${task.time} · ` : ''}
                      {task.title}
                    </Texto>
                    {situation === 'feita' && <SeloStatus status="feita" />}
                    {situation === 'aguardando' && <SeloStatus status="aguardando" />}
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

function DaEscola({ compromissos, hoje }: { compromissos: SchoolEvent[]; hoje: string }) {
  const cores = useTokens();
  return (
    <Cartao style={styles.escola}>
      <View style={styles.escolaTopo}>
        <Icone nome="escola" tamanho={36} />
        <Texto papel="corpoForte" accessibilityRole="header">
          Da escola
        </Texto>
      </View>
      {compromissos.map((c) => (
        <View key={c.id} style={[styles.compromisso, { backgroundColor: cores.marcaSuave }]}>
          <Texto papel="legenda">
            {diaCurto(c.date, hoje)} · {TIPOS_DE_COMPROMISSO[c.kind]}: {c.title}
            {c.time && `, ${c.time.replace(':', 'h')}`}
          </Texto>
        </View>
      ))}
    </Cartao>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, paddingBottom: ALTURA_DAS_ABAS },
  conteudo: { padding: spacing[4], gap: spacing[4], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  topo: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  avatar: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: pillRadius },
  destaque: { gap: spacing[2] },
  escola: { gap: spacing[2] },
  escolaTopo: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  compromisso: { alignSelf: 'flex-start', paddingVertical: spacing[1], paddingHorizontal: spacing[3], borderRadius: pillRadius },
  periodo: { gap: spacing[2] },
  item: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[2] },
  titulo: { flexShrink: 1 },
});
