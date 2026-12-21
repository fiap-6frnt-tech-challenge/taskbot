import { cancelRedemption, DomainError, getShop, requestRedemption, type Shop, type ShopItem, type ShopOrder } from '@taskbot/domain';
import { pillRadius, spacing } from '@taskbot/design-tokens';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import {
  Botao, Cartao, ContadorDePecas, Dialogo, EstadoDaTela, Esqueleto, Icone, Selo, Texto,
  useCoresDeHabilidade, useEstilos, useTokens,
} from '@taskbot/ui-native';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisosDaCrianca, useAvisosDaCrianca } from '@/infra/avisos-da-crianca';
import { chaveDaLoja } from '@/infra/consultas';
import { container } from '@/infra/container';
import { useMeuDia } from '@/infra/preferencias-da-crianca';
import { useCriancaDaSessao } from '@/infra/sessao';
import { useTempoRealDaLoja } from '@/infra/tempo-real';
import { Aurora } from '@/shared/components/aurora';
import { PedidoDeAjuda } from '@/shared/components/pedido-de-ajuda';
import { LARGURA_MAXIMA } from '@/shared/layout';
import { icone } from '@/shared/textos';
import { detalheDoPedido, estadoDoPedido, explicacaoDoSaldo, faltam, faltaNoErro, pecas, tituloDoPedido } from './textos';

// Figma, formato App: 27/1.1 (o Laboratório não tem a tela; segue o tamanho com o peso do modo)
const TITULO = {
  atelie: { family: 'title', size: 27, weight: 800, lineHeight: 1.1 },
  laboratorio: { family: 'title', size: 27, weight: 700, lineHeight: 1.15 },
} as const;

const ERRO_DE_CONEXAO = 'Não deu para enviar agora. Confira a internet e tente de novo.';

export function LojaScreen() {
  const styles = useEstilos(estilos);
  const childId = useCriancaDaSessao();
  const consultas = useQueryClient();
  const { avisar } = useAvisosDaCrianca();
  const cores = useTokens();
  const { width } = useWindowDimensions();
  const { data: dia } = useMeuDia(childId);
  const loja = useQuery({ queryKey: chaveDaLoja(childId), queryFn: () => getShop(container.deps, { childId }) });
  const [atualizando, setAtualizando] = useState(false);
  const [pedindo, setPedindo] = useState<ShopItem | null>(null);
  const [cancelando, setCancelando] = useState<ShopOrder | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useTempoRealDaLoja(dia?.child.familyId, childId);

  useFocusEffect(useCallback(() => {
    void consultas.invalidateQueries({ queryKey: chaveDaLoja(childId) });
  }, [childId, consultas]));

  const recarregar = () => consultas.invalidateQueries({ queryKey: chaveDaLoja(childId) });

  async function atualizar() {
    setAtualizando(true);
    try {
      await consultas.refetchQueries({ queryKey: chaveDaLoja(childId), type: 'active' });
    } finally {
      setAtualizando(false);
    }
  }

  function fechar() {
    setPedindo(null);
    setCancelando(null);
    setErro(null);
  }

  async function pedir(item: ShopItem) {
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      await requestRedemption(container.deps, { childId, rewardId: item.reward.id });
      fechar();
      avisar({ tipo: 'enviado', texto: `Pedido enviado: ${item.reward.title}. As peças ficam guardadas até seu responsável responder.` });
    } catch (e) {
      const falta = faltaNoErro(e);
      if (falta !== undefined) {
        fechar();
        avisar({ tipo: 'informacao', texto: falta > 0 ? `${faltam(falta)} para ${item.reward.title}.` : `Ainda faltam peças para ${item.reward.title}.` });
      } else if (e instanceof DomainError && e.code === 'nao_encontrado') {
        fechar();
        avisar({ tipo: 'informacao', texto: `${item.reward.title} saiu da loja.` });
      } else {
        setErro(ERRO_DE_CONEXAO);
      }
    } finally {
      setEnviando(false);
      await recarregar();
    }
  }

  async function cancelar(pedido: ShopOrder) {
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      await cancelRedemption(container.deps, { childId, redemptionId: pedido.redemption.id });
      fechar();
      avisar({ tipo: 'informacao', texto: 'Pedido cancelado. As peças estão livres de novo.' });
    } catch (e) {
      if (e instanceof DomainError && e.code === 'status_invalido') {
        fechar();
        avisar({ tipo: 'informacao', texto: `Seu responsável já respondeu o pedido de ${tituloDoPedido(pedido)}.` });
      } else {
        setErro(ERRO_DE_CONEXAO);
      }
    } finally {
      setEnviando(false);
      await recarregar();
    }
  }

  const dados = loja.data;
  const simples = dia?.child.preferences.complexity === 'simples';
  const modo = dia?.mode ?? 'atelie';
  const duasColunas = Math.min(width, LARGURA_MAXIMA) >= 640;
  const explicacao = dados && explicacaoDoSaldo(dados);
  const centro = modo === 'atelie' ? styles.centro : undefined;

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <Aurora simples={simples} />
      <View style={styles.tela}>
        <ScrollView
          refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => void atualizar()} />}
          contentContainerStyle={[styles.conteudo, !simples && styles.comAjuda]}>
          <View style={styles.cabecalho}>
            <Texto papel="sobrelinha" cor="textoSuave">LOJA DE TROCAS</Texto>
            <Texto papel={TITULO[modo]} accessibilityRole="header">Troque peças por momentos</Texto>
            {dados && <ContadorDePecas quantidade={dados.balance.available} />}
            {explicacao && <Texto papel="legenda" cor="textoSuave">{explicacao}</Texto>}
          </View>
          {!dados && loja.isError && <EstadoDaTela tipo="erro" onTentarDeNovo={() => void loja.refetch()} />}
          {!dados && !loja.isError && <Esqueleto variante="cartao" />}
          {dados && (
            <>
              {dados.items.length === 0 ? (
                <EstadoDaTela tipo="vazio" titulo="A loja ainda está vazia" texto="Peça para seu responsável cadastrar momentos para vocês fazerem juntos." />
              ) : (
                <View style={styles.grade}>
                  {dados.items.map((item) => (
                    <CartaoDaExperiencia key={item.reward.id} item={item} disponivel={dados.balance.available}
                      style={duasColunas ? styles.metade : styles.inteiro} onPedir={() => setPedindo(item)} />
                  ))}
                </View>
              )}
              <MeusPedidos loja={dados} onCancelar={setCancelando} />
            </>
          )}
        </ScrollView>
        {dia && !simples && <PedidoDeAjuda childId={childId} />}
        <AvisosDaCrianca />
      </View>
      <Dialogo aberto={!!pedindo} onFechar={fechar} titulo="Pedir esta troca?"
        ilustracao={pedindo && <Icone nome={icone(pedindo.reward.icon)} tamanho={72} />}
        acoes={pedindo && (
          <>
            <Botao carregando={enviando} onPress={() => void pedir(pedindo)}>{enviando ? 'Pedindo…' : 'Pedir troca'}</Botao>
            <Botao estilo="fantasma" onPress={fechar} disabled={enviando}>Voltar</Botao>
          </>
        )}>
        {pedindo && (
          <>
            <Texto papel="corpoForte" style={centro}>{pedindo.reward.title} · {pecas(pedindo.reward.cost)}</Texto>
            <Texto cor="textoSuave" style={centro}>As peças ficam guardadas até seu responsável responder.</Texto>
            {erro && <Texto cor="erro" style={centro}>{erro}</Texto>}
          </>
        )}
      </Dialogo>
      <Dialogo aberto={!!cancelando} onFechar={fechar} titulo="Cancelar o pedido?"
        acoes={cancelando && (
          <>
            <Botao carregando={enviando} onPress={() => void cancelar(cancelando)}>{enviando ? 'Cancelando…' : 'Cancelar pedido'}</Botao>
            <Botao estilo="fantasma" onPress={fechar} disabled={enviando}>Manter pedido</Botao>
          </>
        )}>
        {cancelando && (
          <>
            <Texto papel="corpoForte" style={centro}>{tituloDoPedido(cancelando)} · {pecas(cancelando.redemption.cost)}</Texto>
            <Texto cor="textoSuave" style={centro}>As peças ficam livres de novo para outra troca.</Texto>
            {erro && <Texto cor="erro" style={centro}>{erro}</Texto>}
          </>
        )}
      </Dialogo>
    </SafeAreaView>
  );
}

function CartaoDaExperiencia({ item, disponivel, style, onPedir }: {
  item: ShopItem; disponivel: number; style: StyleProp<ViewStyle>; onPedir: () => void;
}) {
  const styles = useEstilos(estilos);
  const { reward, awaiting, missing } = item;
  return (
    <Cartao style={[styles.cartao, style]}>
      <Icone nome={icone(reward.icon)} tamanho={72} />
      <Texto papel="titulo2" accessibilityRole="header">{reward.title}</Texto>
      <View style={styles.selos}>
        <Selo tom="peca">{pecas(reward.cost)}</Selo>
        {reward.familySeal && <Selo tom="marca">vira selo de família</Selo>}
      </View>
      {awaiting ? (
        <Selo tom="aguardando" simbolo="⏳︎">Pedido enviado · aguardando</Selo>
      ) : missing > 0 ? (
        <>
          <BarraDePecas tem={disponivel} custo={reward.cost} />
          <Texto papel="legenda" cor="textoSuave">{faltam(missing)}</Texto>
          <Botao estilo="fantasma" disabled accessibilityHint={`${faltam(missing)} para esta troca`} style={styles.largo}>Ainda não</Botao>
        </>
      ) : (
        <Botao onPress={onPedir} accessibilityLabel={`Pedir esta troca: ${reward.title}`} style={styles.largo}>Pedir esta troca</Botao>
      )}
    </Cartao>
  );
}

function BarraDePecas({ tem, custo }: { tem: number; custo: number }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  // O rosa da barra no Figma (`--s-rosa`) é a cor forte de Autocuidado
  const rosa = useCoresDeHabilidade().autocuidado.forte;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Você tem ${tem} de ${pecas(custo)}`}
      accessibilityValue={{ min: 0, max: custo, now: Math.min(tem, custo) }}
      style={[styles.trilho, { backgroundColor: cores.trilho }]}>
      <View style={[styles.preenchimento, { width: `${Math.min(100, (tem / custo) * 100)}%`, backgroundColor: rosa }]} />
    </View>
  );
}

function MeusPedidos({ loja, onCancelar }: { loja: Shop; onCancelar: (pedido: ShopOrder) => void }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  return (
    <Cartao style={styles.pedidos}>
      <Texto papel="titulo2" accessibilityRole="header">Meus pedidos</Texto>
      {loja.orders.length === 0 && <Texto cor="textoSuave">Quando você pedir uma troca, ela aparece aqui.</Texto>}
      {loja.orders.map((pedido, i) => {
        const { selo, mensagem } = estadoDoPedido(pedido.redemption, loja.today);
        const titulo = tituloDoPedido(pedido);
        return (
          <View key={pedido.redemption.id} style={[styles.linha, i > 0 && { borderTopWidth: 1, borderTopColor: cores.borda }]}>
            <View style={styles.linhaTopo}>
              <Icone nome={icone(pedido.reward?.icon)} tamanho={36} />
              <View style={styles.texto}>
                <Texto papel="corpoForte">{titulo}</Texto>
                <Texto papel="legenda" cor="textoSuave">{detalheDoPedido(pedido.redemption, loja.timezone)}</Texto>
              </View>
            </View>
            <View style={styles.estado}>
              {selo && <Selo tom={selo.tom} simbolo={selo.simbolo}>{selo.texto}</Selo>}
              {mensagem && <Texto papel="legenda" cor="textoSuave">{mensagem}</Texto>}
              {pedido.redemption.status === 'aguardando' && (
                <Botao estilo="suave" tamanho="mini" onPress={() => onCancelar(pedido)} accessibilityLabel={`Cancelar pedido: ${titulo}`}>
                  Cancelar pedido
                </Botao>
              )}
            </View>
          </View>
        );
      })}
    </Cartao>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: spacing[4], gap: spacing[5], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  comAjuda: { paddingBottom: 100 },
  cabecalho: { gap: spacing[1] },
  grade: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing[5] },
  inteiro: { width: '100%' },
  metade: { width: '48.5%' },
  cartao: { padding: spacing[5], gap: spacing[2] + 2 },
  selos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  largo: { alignSelf: 'stretch' },
  trilho: { height: 10, borderRadius: pillRadius, overflow: 'hidden' },
  preenchimento: { height: '100%', borderRadius: pillRadius },
  pedidos: { padding: spacing[5] },
  linha: { gap: spacing[2] + 2, paddingVertical: spacing[3] },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  texto: { flex: 1, minWidth: 0, gap: 2 },
  estado: { paddingLeft: 48, gap: spacing[2], alignItems: 'flex-start' },
  centro: { textAlign: 'center' },
});
