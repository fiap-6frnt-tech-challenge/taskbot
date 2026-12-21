import { chooseOption, getBalance } from '@taskbot/domain';
import { pillRadius, radius, spacing } from '@taskbot/design-tokens';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Botao, Cartao, ContadorDePecas, Esqueleto, EstadoDaTela, Icone, Mascote, Texto, sombra, useAnelDeFoco, useEstilos, usePreferencias, useTokens,
} from '@taskbot/ui-native';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisosDaCrianca } from '@/infra/avisos-da-crianca';
import { container } from '@/infra/container';
import { chaveDoMeuDia, useMeuDia } from '@/infra/preferencias-da-crianca';
import { useCriancaDaSessao } from '@/infra/sessao';
import { PedidoDeAjuda } from '@/shared/components/pedido-de-ajuda';
import { LARGURA_MAXIMA } from '@/shared/layout';
import { icone, plural } from '@/shared/textos';
import { aindaEscolhe, PECA_CRESCE } from './eu-escolho';

type Opcao = 0 | 1 | 2;
const OPCOES: readonly Opcao[] = [0, 1, 2];
// Medidas do Figma no formato App, que os papéis dos tokens não têm
const TITULO = { family: 'title', size: 27, weight: 800, lineHeight: 1.1 } as const;
const APOIO = { family: 'body', size: 18, weight: 400, lineHeight: 1.5 } as const;
const COMECAR = { family: 'title', size: 21, weight: 800, lineHeight: 1.2 } as const;
const PERIODOS = { manha: 'MANHÃ', tarde: 'TARDE', noite: 'NOITE' } as const;

/** Eu escolho: 1 de 3. A escolha fica gravada ao tocar e só vale de vez em "Começar", que abre a tarefa. */
export function EscolherScreen() {
  const styles = useEstilos(estilos);
  const { taskId, date } = useLocalSearchParams<{ taskId?: string; date?: string }>();
  const childId = useCriancaDaSessao();
  const router = useRouter();
  const cores = useTokens();
  const queryClient = useQueryClient();
  const dia = useMeuDia(childId);
  const simples = dia.data?.child.preferences.complexity === 'simples';
  const saldo = useQuery({
    queryKey: ['meu-dia', childId, 'saldo'],
    queryFn: () => getBalance(container.deps, { childId }),
    enabled: !!dia.data && !simples,
  });
  // undefined: vale a escolha gravada; null: tocou em "Escolher outra"
  const [tocada, setTocada] = useState<Opcao | null | undefined>(undefined);
  const [salvando, setSalvando] = useState(false);
  const ocupado = useRef(false);
  const [erro, setErro] = useState(false);

  const item = dia.data && Object.values(dia.data.periods).flat().find((i) => i.task.id === taskId && i.date === date);
  const task = item?.task;
  const gravada = item?.occurrence?.choice as Opcao | undefined;
  const escolha = tocada === undefined ? gravada : tocada ?? undefined;
  const voltar = () => router.replace('/');

  async function escolher(opcao: Opcao) {
    if (ocupado.current || !item || opcao === escolha) return;
    if (opcao === gravada) return setTocada(undefined);
    ocupado.current = true;
    setTocada(opcao);
    setSalvando(true);
    setErro(false);
    try {
      await chooseOption(container.deps, { childId, taskId: item.task.id, date: item.date, choice: opcao });
      // A tarefa guiada pode ter guardado o título da opção anterior
      queryClient.removeQueries({ queryKey: ['tarefa-guiada', childId, item.task.id, item.date] });
    } catch {
      setErro(true);
    }
    await queryClient.invalidateQueries({ queryKey: chaveDoMeuDia(childId), exact: true });
    setTocada(undefined);
    setSalvando(false);
    ocupado.current = false;
  }

  // Já começou (em outro aparelho, por exemplo): a escolha não muda mais
  if (item && task?.choices && !aindaEscolhe(item)) return <Redirect href={{ pathname: '/tarefa', params: { taskId: task.id, date: item.date } }} />;

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {!dia.data && (dia.isError ? <EstadoDaTela tipo="erro" onTentarDeNovo={() => void dia.refetch()} /> : <Esqueleto variante="cartao" />)}
        {dia.data && !task?.choices && (
          <EstadoDaTela tipo="vazio" titulo="Esta tarefa saiu do dia" texto="Veja o que mais tem para hoje." acao={<Botao onPress={voltar}>Voltar ao dia</Botao>} />
        )}
        {dia.data && item && task?.choices && (
          <>
            <View style={styles.cabecalho}>
              <Texto papel="sobrelinha" cor="textoSuave">
                {[PERIODOS[task.period], task.time, `${task.pieces} ${plural(task.pieces, 'PEÇA', 'PEÇAS')}`].filter(Boolean).join(' · ')}
              </Texto>
              <Texto papel={TITULO} accessibilityRole="header">Eu escolho! Qual você quer fazer?</Texto>
              {!simples && saldo.data && <ContadorDePecas quantidade={saldo.data.available} />}
            </View>
            <Botao estilo="fantasma" onPress={voltar}>← Voltar ao dia</Botao>
            <Texto papel={APOIO} cor="textoSuave">
              Seus responsáveis combinaram estas 3. Qualquer uma vale as mesmas peças e {PECA_CRESCE[task.skill]}.
            </Texto>
            <View accessibilityRole="radiogroup" accessibilityLabel="Opções" style={styles.opcoes}>
              {OPCOES.map((opcao) => {
                const { title, icon, hint } = task.choices![opcao];
                return (
                  <CartaoDeOpcao key={opcao} titulo={title} nomeDoIcone={icon} marcada={escolha === opcao}
                    detalhe={[task.durationMinutes && `${task.durationMinutes} min`, hint].filter(Boolean).join(' · ')}
                    onPress={() => void escolher(opcao)} />
                );
              })}
            </View>
            {erro && <Texto accessibilityRole="alert" cor="erro">Não conseguimos guardar sua escolha agora. Tente de novo quando a internet voltar.</Texto>}
            {escolha !== undefined && (
              <View style={styles.acoes}>
                <Botao tamanho="grande" carregando={salvando} style={styles.comecar}
                  onPress={() => router.replace({ pathname: '/tarefa', params: { taskId: task.id, date: item.date, escolhida: '1' } })}>
                  <Texto papel={COMECAR} cor="sobreMarca" style={styles.rotulo}>{`Começar: ${task.choices[escolha].title}`}</Texto>
                </Botao>
                <Botao estilo="fantasma" disabled={salvando} onPress={() => setTocada(null)}>Escolher outra</Botao>
              </View>
            )}
            {!simples && (
              <Cartao style={styles.mensagem}>
                <Mascote expressao="incentivo" tamanho={64} nome={dia.data.child.robotName} cor={dia.data.child.robotColor} />
                <Texto papel="corpoForte" style={styles.flex}>
                  {dia.data.child.robotName}: escolher também é uma habilidade! Você decide e eu monto mais uma peça.
                </Texto>
              </Cartao>
            )}
          </>
        )}
      </ScrollView>
      <PedidoDeAjuda childId={childId} />
      <AvisosDaCrianca />
    </SafeAreaView>
  );
}

function CartaoDeOpcao({ titulo, nomeDoIcone, detalhe, marcada, onPress }: {
  titulo: string; nomeDoIcone: string; detalhe: string; marcada: boolean; onPress: () => void;
}) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const foco = useAnelDeFoco(cores);
  return (
    <Pressable accessibilityRole="radio" aria-checked={marcada} accessibilityLabel={[titulo, detalhe].filter(Boolean).join(', ')}
      onPress={onPress} onFocus={foco.onFocus} onBlur={foco.onBlur}
      style={[styles.opcao, {
        borderRadius: radius[modo].card,
        borderColor: marcada ? cores.marca : modo === 'atelie' ? 'transparent' : cores.borda,
        backgroundColor: marcada ? cores.marcaSuave : cores.superficie,
        boxShadow: sombra(modo === 'atelie' ? 'cartao' : 'vidro', cores),
      }, foco.estilo]}>
      <View style={styles.icone}><Icone nome={icone(nomeDoIcone)} tamanho={90} /></View>
      <Texto papel="titulo1">{titulo}</Texto>
      {!!detalhe && <Texto papel="legenda" cor="textoSuave">{detalhe}</Texto>}
      {marcada && <View style={[styles.selo, { backgroundColor: cores.marca }]}><Texto papel="etiqueta" cor="sobreMarca">✓ Sua escolha</Texto></View>}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { gap: 18, paddingTop: 20, paddingHorizontal: spacing[4], paddingBottom: 100, width: '100%', maxWidth: LARGURA_MAXIMA, alignSelf: 'center' },
  cabecalho: { alignItems: 'flex-start' },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  opcao: { flexGrow: 1, flexBasis: 220, gap: spacing[3], padding: spacing[6], borderWidth: 4 },
  icone: { alignItems: 'center' },
  selo: { alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: spacing[3], borderRadius: pillRadius },
  acoes: { gap: spacing[3] },
  comecar: { alignSelf: 'stretch', paddingHorizontal: spacing[3] },
  rotulo: { flexShrink: 1, textAlign: 'center' },
  mensagem: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20 },
  flex: { flex: 1, minWidth: 0 },
});
