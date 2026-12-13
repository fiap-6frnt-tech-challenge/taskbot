import { markAlertRead, type Alert } from '@taskbot/domain';
import { pillRadius, radius, spacing } from '@taskbot/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { AreaDeAvisos, Aviso, Botao, Cartao, EstadoDaTela, Esqueleto, Icone, Texto, useTokens } from '@taskbot/ui-native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { chaveDaFamilia } from '@/infra/consultas';
import { container } from '@/infra/container';
import { useResponsavelDaSessao } from '@/infra/sessao';
import { ALTURA_DAS_ABAS, LARGURA_MAXIMA } from '@/shared/layout';
import { useAlertas } from './consultas';
import { linhasDoResumo, quando, textoDoAlerta } from './textos';

const RECENTES = 30;
const SELO = { family: 'body', size: 13, weight: 700, lineHeight: 1.35 } as const;
const FALHA = 'Não conseguimos falar com o servidor agora. Tente de novo daqui a pouco.';

export function AlertasScreen() {
  const { familyId } = useResponsavelDaSessao();
  const { data, isError, refetch } = useAlertas(familyId);
  const consultas = useQueryClient();
  const cores = useTokens();
  const [marcando, setMarcando] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);
  const fecharFalha = useCallback(() => setFalhou(false), []);

  if (!data) {
    return (
      <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
        <View style={styles.conteudo}>
          {isError ? <EstadoDaTela tipo="erro" onTentarDeNovo={() => void refetch()} /> : <Esqueleto variante="cartao" />}
        </View>
      </SafeAreaView>
    );
  }

  const { alertas, nomes, fuso, hoje, resumo } = data;
  const ajudas = alertas.filter((a) => a.kind === 'ajuda' && !a.readAt);
  const recentes = alertas.filter((a) => !ajudas.includes(a)).slice(0, RECENTES);
  const naoVistos = alertas.filter((a) => !a.readAt);

  async function marcar(chave: string, lista: Alert[]) {
    setMarcando(chave);
    setFalhou(false);
    try {
      await Promise.all(lista.map((a) => markAlertRead(container.deps, familyId, a.id)));
    } catch {
      setFalhou(true);
    } finally {
      setMarcando(null);
      await consultas.invalidateQueries({ queryKey: chaveDaFamilia(familyId) });
    }
  }

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Texto papel="sobrelinha" cor="textoSuave">
            ALERTAS
          </Texto>
          <Texto papel="display" accessibilityRole="header">
            O que precisa de você
          </Texto>
          {naoVistos.length > 1 && (
            <Botao
              estilo="fantasma"
              tamanho="mini"
              carregando={marcando === 'todos'}
              disabled={marcando !== null && marcando !== 'todos'}
              onPress={() => void marcar('todos', naoVistos)}
              style={styles.inicio}>
              {marcando === 'todos' ? 'Marcando…' : 'Marcar tudo como visto'}
            </Botao>
          )}
        </View>

        {ajudas.map((alerta) => {
          const { titulo, detalhe } = textoDoAlerta(alerta, nomes);
          return (
            <View key={alerta.id} style={[styles.ajuda, { backgroundColor: cores.ajudaSuave, borderColor: cores.ajuda }]}>
              <View style={styles.linha}>
                <Icone nome="ajuda" tamanho={44} />
                <View style={styles.textos}>
                  <Texto papel="corpoForte">{titulo}</Texto>
                  <Texto papel="legenda" cor="textoSuave">
                    {[detalhe, quando(alerta.createdAt, hoje, fuso)].filter(Boolean).join(' · ')}
                  </Texto>
                </View>
              </View>
              <Botao
                estilo="neutro"
                carregando={marcando === alerta.id}
                disabled={marcando !== null && marcando !== alerta.id}
                onPress={() => void marcar(alerta.id, [alerta])}
                accessibilityLabel={`Marcar como visto: ${titulo}`}
                style={styles.inicio}>
                {marcando === alerta.id ? 'Marcando…' : 'Marcar como visto'}
              </Botao>
            </View>
          );
        })}

        <View style={[styles.resumo, { backgroundColor: cores.marcaSuave }]}>
          <Texto papel="titulo2" accessibilityRole="header">
            Resumo de hoje
          </Texto>
          {linhasDoResumo(resumo, nomes).map((linha) => (
            <View key={linha} style={styles.item}>
              <Texto importantForAccessibility="no" accessibilityElementsHidden>
                •
              </Texto>
              <Texto style={styles.textos}>{linha}</Texto>
            </View>
          ))}
        </View>

        <Cartao style={styles.recentes}>
          <Texto papel="titulo2" accessibilityRole="header">
            Recentes
          </Texto>
          {recentes.length === 0 && <Texto cor="textoSuave">Nenhum alerta por enquanto.</Texto>}
          {recentes.map((alerta, i) => {
            const { icone, titulo, detalhe } = textoDoAlerta(alerta, nomes);
            const novo = !alerta.readAt;
            return (
              <View key={alerta.id} style={[styles.recente, i > 0 && { borderTopWidth: 1, borderTopColor: cores.borda }]}>
                <View style={styles.linha}>
                  <Icone nome={icone} tamanho={36} />
                  <View style={styles.textos}>
                    <Texto papel="corpoForte">{titulo}</Texto>
                    {detalhe && (
                      <Texto papel="legenda" cor="textoSuave">
                        {detalhe}
                      </Texto>
                    )}
                  </View>
                  <View style={styles.lateral}>
                    {novo && (
                      <View style={[styles.novo, { backgroundColor: alerta.kind === 'ajuda' ? cores.ajudaSuave : cores.aguardandoSuave }]}>
                        <Texto papel={SELO} cor={alerta.kind === 'ajuda' ? 'ajuda' : 'aguardando'}>
                          Novo
                        </Texto>
                      </View>
                    )}
                    <Texto papel="legenda" cor="textoSuave">
                      {quando(alerta.createdAt, hoje, fuso)}
                    </Texto>
                  </View>
                </View>
                {novo && (
                  <Botao
                    estilo="fantasma"
                    tamanho="mini"
                    carregando={marcando === alerta.id}
                    disabled={marcando !== null && marcando !== alerta.id}
                    onPress={() => void marcar(alerta.id, [alerta])}
                    accessibilityLabel={`Marcar como visto: ${titulo}`}
                    style={styles.inicio}>
                    {marcando === alerta.id ? 'Marcando…' : 'Marcar como visto'}
                  </Botao>
                )}
              </View>
            );
          })}
        </Cartao>
      </ScrollView>
      <View pointerEvents="box-none" style={styles.avisos}>
        <AreaDeAvisos>
          {falhou && (
            <Aviso tipo="erro" onFechar={fecharFalha}>
              {FALHA}
            </Aviso>
          )}
        </AreaDeAvisos>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, paddingBottom: ALTURA_DAS_ABAS },
  conteudo: { gap: spacing[4], padding: spacing[4], paddingBottom: spacing[12] + spacing[12], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  cabecalho: { gap: spacing[3] },
  inicio: { alignSelf: 'flex-start' },
  ajuda: { gap: spacing[3], padding: spacing[4], borderWidth: 1.5, borderRadius: radius.pais.card },
  linha: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  textos: { flex: 1, gap: 2 },
  resumo: { gap: spacing[2], padding: spacing[5], borderRadius: radius.pais.card },
  item: { flexDirection: 'row', gap: spacing[2] },
  recentes: { gap: spacing[1] },
  recente: { gap: spacing[2], paddingVertical: spacing[3] },
  lateral: { alignItems: 'flex-end', gap: spacing[1] },
  novo: { paddingHorizontal: spacing[2], paddingVertical: 2, borderRadius: pillRadius },
  avisos: { ...StyleSheet.absoluteFill, bottom: ALTURA_DAS_ABAS },
});
