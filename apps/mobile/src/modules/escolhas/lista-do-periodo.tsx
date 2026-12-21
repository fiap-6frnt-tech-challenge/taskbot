import { applyDayOrder, reorderDay, type ChildId, type DayPeriod, type MyDay, type MyDayItem } from '@taskbot/domain';
import { buttonHeights, pillRadius, spacing } from '@taskbot/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { Botao, Texto, useEstilos, useTokens } from '@taskbot/ui-native';
import { Fragment, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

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
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const queryClient = useQueryClient();
  const cartoes = useRef(new Map<string, ComponentRef<typeof View>>());
  const centros = useRef<number[]>([]);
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

  // Mede ao pegar, e não no onLayout: no navegador ele não avisa quando o cartão só muda de lugar
  function pegar() {
    centros.current = livres.map((livre) => {
      const { y, height } = cartoes.current.get(livre)!.getBoundingClientRect();
      return y + height / 2;
    });
  }

  function soltar(id: string, dy: number) {
    setArraste(null);
    const de = livres.indexOf(id);
    void trocar(de, posicaoAoSoltar(centros.current, de, dy));
  }

  return (
    <View style={styles.lista}>
      {itens.map((item) => {
        const { id, title } = item.task;
        const posicao = livres.indexOf(id);
        if (posicao < 0 || livres.length < 2) return <Fragment key={`${id}:${item.date}`}>{renderItem(item)}</Fragment>;
        const arrastando = arraste?.id === id;
        // collapsable: sem isso a view nativa é recriada ao ganhar o deslocamento, e o iOS cancela o toque
        return (
          <View key={`${id}:${item.date}`}
            collapsable={false}
            ref={(cartao) => { if (cartao) cartoes.current.set(id, cartao); }}
            style={[styles.item, arrastando && [styles.arrastando, { backgroundColor: cores.fundo, transform: [{ translateY: arraste.dy }] }]]}>
            {renderItem(item)}
            <View style={styles.controles}>
              <Alca onPegar={pegar} onArrastar={(dy) => setArraste({ id, dy })} onSoltar={(dy) => soltar(id, dy)} onCancelar={() => setArraste(null)} />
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

/** Gesto nativo: segura a rolagem da lista durante o arraste. Fora do leitor de tela, que usa Subir e Descer. */
function Alca({ onPegar, onArrastar, onSoltar, onCancelar }: { onPegar: () => void; onArrastar: (dy: number) => void; onSoltar: (dy: number) => void; onCancelar: () => void }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  // Posição do dedo, e não translationY: ele descarta o que o dedo andou antes de o gesto ativar
  const inicio = useRef(0);
  const gesto = usePanGesture({
    disableReanimated: true,
    minDistance: 1,
    hitSlop: 5,
    onBegin: (evento) => { inicio.current = evento.absoluteY; onPegar(); },
    onUpdate: (evento) => onArrastar(evento.absoluteY - inicio.current),
    onDeactivate: (evento) => (evento.canceled ? onCancelar() : onSoltar(evento.absoluteY - inicio.current)),
  });
  return (
    <GestureDetector gesture={gesto}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden
        style={[styles.alca, { backgroundColor: cores.superficie2 }]}>
        {/* U+FE0E: sem ele, o iOS troca a seta por um emoji */}
        <Texto papel="etiqueta" cor="textoSuave" style={styles.semSelecao}>{'↕\uFE0E Arrastar'}</Texto>
      </View>
    </GestureDetector>
  );
}

const estilos = StyleSheet.create({
  lista: { gap: spacing[2] },
  item: { gap: spacing[2] },
  arrastando: { zIndex: 1 },
  controles: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[2] },
  alca: { minHeight: buttonHeights.mini, justifyContent: 'center', paddingHorizontal: spacing[4], borderRadius: pillRadius },
  semSelecao: { userSelect: 'none' },
});
