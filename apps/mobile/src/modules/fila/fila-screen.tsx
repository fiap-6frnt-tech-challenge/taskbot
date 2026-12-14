import { approveCompletion, approveEach, reviewTogether, undoApproval, type Autonomy, type AwaitingItem, type ApprovedItem } from '@taskbot/domain';
import { spacing } from '@taskbot/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { AreaDeAvisos, Aviso, Botao, Cartao, EstadoDaTela, Esqueleto, Icone, Texto, useTokens } from '@taskbot/ui-native';
import { Fragment, useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { chaveDaFamilia } from '@/infra/consultas';
import { container } from '@/infra/container';
import { useResponsavelDaSessao } from '@/infra/sessao';
import { ALTURA_DAS_ABAS, LARGURA_MAXIMA } from '@/shared/layout';
import { plural } from '@/shared/textos';
import { Aprovada, Aprovacao } from './aprovacao';
import { useFila } from './consultas';
import { mensagemDoErro, textoDoConflito, type Mensagem } from './mensagens';

// Figma, formato App (o papel `display` tem 32)
const TITULO = { family: 'title', size: 30, weight: 700, lineHeight: 1.15 } as const;

type Acao = { id: string; tipo: 'aprovando' | 'revisando' | 'desfazendo' } | { id: 'todas'; tipo: 'lote' };

function useAgora(limites: Date[]) {
  const [agora, setAgora] = useState(() => Date.now());
  const proximo = limites.map((d) => d.getTime()).filter((t) => t > agora).sort((a, b) => a - b)[0];
  useEffect(() => {
    if (proximo === undefined) return;
    const timer = setTimeout(() => setAgora(Date.now()), proximo - Date.now() + 50);
    return () => clearTimeout(timer);
  }, [proximo]);
  return agora;
}

export function FilaScreen() {
  const { guardianId, familyId } = useResponsavelDaSessao();
  const { data: fila, isError, refetch } = useFila(familyId);
  const consultas = useQueryClient();
  const cores = useTokens();
  const [autonomias, setAutonomias] = useState<Record<string, Autonomy>>({});
  const [acao, setAcao] = useState<Acao | null>(null);
  const [recentes, setRecentes] = useState<Set<string>>(() => new Set());
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const fecharMensagem = useCallback(() => setMensagem(null), []);
  const agora = useAgora(fila?.approvedToday.map((i) => i.undoUntil) ?? []);

  if (!fila) {
    return (
      <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
        <View style={styles.conteudo}>
          {isError ? <EstadoDaTela tipo="erro" onTentarDeNovo={() => void refetch()} /> : <Esqueleto variante="cartao" />}
        </View>
      </SafeAreaView>
    );
  }

  const fuso = fila.timezone;
  const autonomiaDe = (item: AwaitingItem) => autonomias[item.occurrence.id] ?? item.autonomy;

  async function executar(nova: Acao, tarefa: () => Promise<Mensagem | null>, titulo: string) {
    setAcao(nova);
    try {
      setMensagem(await tarefa());
    } catch (erro) {
      setMensagem(mensagemDoErro(erro, titulo, fuso));
    } finally {
      setAcao(null);
      await consultas.invalidateQueries({ queryKey: chaveDaFamilia(familyId) });
    }
  }

  const aprovar = (item: AwaitingItem) =>
    executar({ id: item.occurrence.id, tipo: 'aprovando' }, async () => {
      await approveCompletion(container.deps, { guardianId, completionId: item.occurrence.id, autonomy: autonomiaDe(item) });
      setRecentes((r) => new Set(r).add(item.occurrence.id));
      return { tipo: 'sucesso', texto: `Aprovada: ${item.title} · ${item.childName}.` };
    }, item.title);

  const revisar = (item: AwaitingItem) =>
    executar({ id: item.occurrence.id, tipo: 'revisando' }, async () => {
      await reviewTogether(container.deps, { guardianId, completionId: item.occurrence.id });
      return { tipo: 'informacao', texto: `${item.title} voltou para ${item.childName} revisar com você. Nada foi tirado.` };
    }, item.title);

  const desfazer = (item: ApprovedItem) =>
    executar({ id: item.occurrence.id, tipo: 'desfazendo' }, async () => {
      await undoApproval(container.deps, { guardianId, completionId: item.occurrence.id });
      return { tipo: 'informacao', texto: `Aprovação desfeita: ${item.title} voltou para a fila.` };
    }, item.title);

  const aprovarTodas = () =>
    executar({ id: 'todas', tipo: 'lote' }, async () => {
      const itens = fila.awaiting;
      const lote = await approveEach(container.deps, {
        guardianId,
        items: itens.map((i) => ({ completionId: i.occurrence.id, autonomy: autonomiaDe(i), helpRequested: i.occurrence.helpRequested })),
      });
      setRecentes((r) => new Set([...r, ...lote.approved.map((o) => o.id)]));
      const aprovadas = `${lote.approved.length} ${plural(lote.approved.length, 'tarefa aprovada', 'tarefas aprovadas')}.`;
      const [decidida, ...outras] = lote.alreadyDecided;
      if (!decidida) return { tipo: 'sucesso', texto: aprovadas };
      const titulo = itens.find((i) => i.occurrence.id === decidida.occurrenceId)?.title ?? 'Uma tarefa';
      const conflito = outras.length === 0 ? textoDoConflito(titulo, decidida.details, fuso) : `${lote.alreadyDecided.length} já tinham sido decididas por outro responsável.`;
      return { tipo: 'informacao', texto: `${aprovadas} ${conflito}` };
    }, 'Aprovar todas');

  const total = fila.awaiting.length;

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Texto papel="sobrelinha" cor="textoSuave">
            FILA DE CONFIRMAÇÃO
          </Texto>
          <Texto papel={TITULO} accessibilityRole="header">
            {total === 0 ? 'Nada para confirmar' : `${total} para confirmar`}
          </Texto>
        </View>

        {total === 0 ? (
          <EstadoDaTela tipo="vazio" titulo="Tudo confirmado por aqui" texto="Quando uma criança enviar uma tarefa, ela aparece nesta fila." />
        ) : (
          <>
            <Texto cor="textoSuave">Diga como foi: isso faz a peça do robô evoluir. &quot;Revisar juntos&quot; devolve a tarefa sem tirar nada.</Texto>
            <Cartao style={styles.lista}>
              {fila.awaiting.map((item, i) => (
                <Fragment key={item.occurrence.id}>
                  {i > 0 && <View style={[styles.separador, { backgroundColor: cores.borda }]} />}
                  <Aprovacao
                    item={item}
                    hoje={fila.today}
                    fuso={fuso}
                    autonomia={autonomiaDe(item)}
                    onAutonomia={(a) => setAutonomias((atual) => ({ ...atual, [item.occurrence.id]: a }))}
                    acao={acao?.id === item.occurrence.id && (acao.tipo === 'aprovando' || acao.tipo === 'revisando') ? acao.tipo : undefined}
                    bloqueada={acao !== null}
                    onAprovar={() => void aprovar(item)}
                    onRevisar={() => void revisar(item)}
                  />
                </Fragment>
              ))}
            </Cartao>
            {total > 1 && (
              <Botao
                icone={<Icone nome="check" />}
                carregando={acao?.tipo === 'lote'}
                disabled={acao !== null && acao.tipo !== 'lote'}
                onPress={() => void aprovarTodas()}
                accessibilityHint="Cada tarefa entra com a autonomia marcada nela"
                style={styles.largo}>
                {acao?.tipo === 'lote' ? 'Aprovando…' : `Aprovar todas (${total})`}
              </Botao>
            )}
          </>
        )}

        <Cartao style={styles.aprovadas}>
          <Texto papel="titulo2" accessibilityRole="header">
            Aprovadas hoje
          </Texto>
          {fila.approvedToday.length === 0 ? (
            <Texto cor="textoSuave">Nenhuma aprovação manual hoje.</Texto>
          ) : (
            fila.approvedToday.map((item) => (
              <Aprovada
                key={item.occurrence.id}
                item={item}
                fuso={fuso}
                recente={recentes.has(item.occurrence.id)}
                podeDesfazer={item.undoUntil.getTime() > agora}
                desfazendo={acao?.id === item.occurrence.id && acao.tipo === 'desfazendo'}
                bloqueada={acao !== null}
                onDesfazer={() => void desfazer(item)}
              />
            ))
          )}
        </Cartao>
      </ScrollView>
      <View pointerEvents="box-none" style={styles.avisos}>
        <AreaDeAvisos>
          {mensagem && (
            <Aviso tipo={mensagem.tipo} onFechar={fecharMensagem}>
              {mensagem.texto}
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
  lista: { paddingVertical: spacing[1] },
  separador: { height: 1 },
  largo: { alignSelf: 'stretch' },
  aprovadas: { gap: spacing[2] },
  avisos: { ...StyleSheet.absoluteFill, bottom: ALTURA_DAS_ABAS },
});
