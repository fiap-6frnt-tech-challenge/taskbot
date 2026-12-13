import { applyDayOrder, reorderDay, type ChildId, type DayPeriod, type MyDay, type MyDayItem } from '@taskbot/domain';
import { buttonHeights, pillRadius, spacing } from '@taskbot/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { Botao, Texto, useTokens } from '@taskbot/ui-native';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { container } from '@/infra/container';
import { chaveDoMeuDia } from '@/infra/preferencias-da-crianca';
import { mover, posicaoAoSoltar } from './ordem';

const TROCADA = 'Ordem trocada. Você decide!';

/**
 * As tarefas de um período do Meu dia. As de ordem livre ganham a alça de arrastar e, como
 * alternativa acessível, os botões Subir e Descer. Elas trocam de lugar só entre si e só hoje.
 */
export function ListaDoPeriodo({ childId, date, periodo, itens, renderItem }: {
  childId: ChildId;
  date: string;
  periodo: DayPeriod;
  itens: MyDayItem[];
  renderItem: (item: MyDayItem) => ReactNode;
}) {
  const cores = useTokens();
  const queryClient = useQueryClient();
  const centros = useRef(new Map<string, number>());
  const inicio = useRef(0);
  const salvando = useRef(false);
  const [arraste, setArraste] = useState<{ id: string; dy: number } | null>(null);
  const [aviso, setAviso] = useState<'trocada' | 'erro' | null>(null);
  const livres = itens.filter((item) => item.task.freeOrder).map((item) => item.task.id);

  async function trocar(de: number, para: number) {
    if (salvando.current || de === para) return;
    salvando.current = true;
    setAviso(null);
    const ordem = mover(livres, de, para);
    const alvo = { queryKey: chaveDoMeuDia(childId), exact: true };
    try {
      // A lista muda na hora; a busca no fim traz o destaque novo ou, se não salvou, a ordem antiga
      await queryClient.cancelQueries(alvo);
      queryClient.setQueryData<MyDay>(alvo.queryKey, (dia) => dia && { ...dia, periods: { ...dia.periods, [periodo]: applyDayOrder(dia.periods[periodo], ordem) } });
      await reorderDay(container.deps, { childId, date, period: periodo, taskIds: ordem });
      setAviso('trocada');
      AccessibilityInfo.announceForAccessibility(`${TROCADA} Posição ${para + 1} de ${livres.length}.`);
    } catch {
      setAviso('erro');
    } finally {
      salvando.current = false;
      void queryClient.invalidateQueries(alvo);
    }
  }

  function soltar(id: string, dy: number) {
    setArraste(null);
    const medidas = livres.map((livre) => centros.current.get(livre));
    if (medidas.some((centro) => centro === undefined)) return;
    const de = livres.indexOf(id);
    void trocar(de, posicaoAoSoltar(medidas as number[], de, dy));
  }

  return (
    <View style={styles.lista}>
      {itens.map((item) => {
        const { id, title } = item.task;
        const posicao = livres.indexOf(id);
        if (posicao < 0 || livres.length < 2) return <Fragment key={`${id}:${item.date}`}>{renderItem(item)}</Fragment>;
        const arrastando = arraste?.id === id;
        return (
          <View key={`${id}:${item.date}`}
            onLayout={({ nativeEvent: { layout } }) => centros.current.set(id, layout.y + layout.height / 2)}
            style={[styles.item, arrastando && [styles.arrastando, { backgroundColor: cores.fundo, transform: [{ translateY: arraste.dy }] }]]}>
            {renderItem(item)}
            <View style={styles.controles}>
              <View
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
                aria-hidden
                hitSlop={5}
                onStartShouldSetResponder={() => !salvando.current}
                onResponderTerminationRequest={() => false}
                onResponderGrant={({ nativeEvent }) => { inicio.current = nativeEvent.pageY; setArraste({ id, dy: 0 }); }}
                onResponderMove={({ nativeEvent }) => setArraste({ id, dy: nativeEvent.pageY - inicio.current })}
                onResponderRelease={({ nativeEvent }) => soltar(id, nativeEvent.pageY - inicio.current)}
                onResponderTerminate={() => setArraste(null)}
                style={[styles.alca, { backgroundColor: cores.superficie2 }]}>
                <Texto papel="etiqueta" cor="textoSuave" style={styles.semSelecao}>↕ Arrastar</Texto>
              </View>
              <Botao estilo="fantasma" tamanho="mini" accessibilityLabel={`Subir: ${title}`} disabled={posicao === 0}
                onPress={() => void trocar(posicao, posicao - 1)}>↑ Subir</Botao>
              <Botao estilo="fantasma" tamanho="mini" accessibilityLabel={`Descer: ${title}`} disabled={posicao === livres.length - 1}
                onPress={() => void trocar(posicao, posicao + 1)}>↓ Descer</Botao>
            </View>
          </View>
        );
      })}
      {aviso === 'trocada' && <Texto papel="corpoForte">{TROCADA}</Texto>}
      {aviso === 'erro' && <Texto accessibilityRole="alert" cor="erro">Não conseguimos trocar a ordem agora. Tente de novo quando a internet voltar.</Texto>}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: spacing[2] },
  item: { gap: spacing[2] },
  arrastando: { zIndex: 1 },
  controles: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[2] },
  alca: { minHeight: buttonHeights.mini, justifyContent: 'center', paddingHorizontal: spacing[4], borderRadius: pillRadius },
  semSelecao: { userSelect: 'none' },
});
