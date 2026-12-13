import { getBalance, getRobotPanel, requestHelp, type DayPeriod, type MyDay, type MyDayItem, type SchoolEvent } from '@taskbot/domain';
import { pillRadius, spacing } from '@taskbot/design-tokens';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Botao, BotaoDeAjuda, Cartao, CartaoDeEstatistica, CartaoDeTarefa, ContadorDePecas, Dialogo, Esqueleto, EstadoDaTela,
  Icone, ItemDaLinhaDoTempo, Mascote, SeloStatus, Texto, useCoresDeHabilidade, usePreferencias, useTokens,
  type EstadoDoCartao, type StatusTarefa,
} from '@taskbot/ui-native';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { container } from '@/infra/container';
import { AvisosDaCrianca } from '@/infra/avisos-da-crianca';
import { chaveDoMeuDia, useMeuDia } from '@/infra/preferencias-da-crianca';
import { useCriancaDaSessao, useSessao } from '@/infra/sessao';
import { LARGURA_MAXIMA } from '@/shared/layout';
import { diaCurto, icone, TIPOS_DE_COMPROMISSO } from '@/shared/textos';

const PERIODOS: { id: DayPeriod; nome: string }[] = [
  { id: 'manha', nome: 'Manhã' },
  { id: 'tarde', nome: 'Tarde' },
  { id: 'noite', nome: 'Noite' },
];

function dataPorExtenso(data: string) {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(`${data}T12:00:00Z`)).toUpperCase();
}

function estado(item: MyDayItem): StatusTarefa {
  return item.situation === 'pausada' && item.occurrence?.helpRequested ? 'pausada_ajuda' : item.situation;
}

function estadoDoCartao(item: MyDayItem): EstadoDoCartao {
  const status = estado(item);
  if (status === 'em_andamento' || status === 'pausada' || status === 'pausada_ajuda' || status === 'em_revisao' || status === 'feita' || status === 'aguardando') return status;
  return 'a_fazer';
}

function detalhe(item: MyDayItem) {
  const { task } = item;
  return [task.time, task.durationMinutes ? `${task.durationMinutes} min` : undefined, `${task.pieces} ${task.pieces === 1 ? 'peça' : 'peças'}`]
    .filter(Boolean).join(' · ');
}

export function MeuDiaScreen() {
  const childId = useCriancaDaSessao();
  const dia = useMeuDia(childId);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { trocarDePerfil } = useSessao();
  const cores = useTokens();
  const preferencias = usePreferencias();
  const [atualizando, setAtualizando] = useState(false);
  const [ajudaAberta, setAjudaAberta] = useState(false);
  const [ajudaEnviada, setAjudaEnviada] = useState(false);
  const [enviandoAjuda, setEnviandoAjuda] = useState(false);
  const [erroAjuda, setErroAjuda] = useState(false);
  const [instante, setInstante] = useState(() => new Date());
  const familyId = dia.data?.child.familyId;
  const saldo = useQuery({
    queryKey: ['meu-dia', childId, 'saldo'],
    queryFn: () => getBalance(container.deps, { childId }),
    enabled: !!dia.data && dia.data.child.preferences.complexity !== 'simples',
  });
  const robo = useQuery({
    queryKey: ['meu-dia', childId, 'robo'],
    queryFn: () => getRobotPanel(container.deps, { childId, familyId: familyId! }),
    enabled: !!familyId && dia.data?.mode === 'laboratorio' && dia.data.child.preferences.complexity !== 'simples',
  });
  const familia = useQuery({
    queryKey: ['meu-dia', childId, 'fuso', familyId],
    queryFn: () => container.deps.families.findById(familyId!),
    enabled: !!familyId,
  });

  useFocusEffect(useCallback(() => {
    setInstante(new Date());
    void queryClient.invalidateQueries({ queryKey: chaveDoMeuDia(childId) });
  }, [childId, queryClient]));

  useEffect(() => {
    const intervalo = setInterval(() => setInstante(new Date()), 60_000);
    return () => clearInterval(intervalo);
  }, []);

  async function atualizar() {
    setAtualizando(true);
    try {
      await queryClient.refetchQueries({ queryKey: chaveDoMeuDia(childId), type: 'active' });
    } finally {
      setAtualizando(false);
    }
  }

  const dados = dia.data;
  const simples = dados?.child.preferences.complexity === 'simples';
  const laboratorio = dados?.mode === 'laboratorio';
  const hora = Number(new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit', hourCycle: 'h23', ...(familia.data?.timezone ? { timeZone: familia.data.timezone } : {}),
  }).format(instante));
  const agora: DayPeriod = hora < 12 ? 'manha' : hora < 18 ? 'tarde' : 'noite';
  const itens = dados ? PERIODOS.flatMap(({ id }) => dados.periods[id]) : [];
  const concluidas = itens.filter((item) => item.situation === 'feita').length;
  const dominios = robo.data?.pieces.flatMap((p) => p.mastery ? [p.mastery] : []) ?? [];
  const totalDominio = dominios.reduce((total, p) => total + p.total, 0);
  const propria = totalDominio ? `${Math.round(dominios.reduce((total, p) => total + p.own, 0) / totalDominio * 100)}%` : '—';
  const abrir = (item: MyDayItem) => router.push({ pathname: '/tarefa', params: { taskId: item.task.id, date: item.date } });

  async function pedirAjuda() {
    if (enviandoAjuda) return;
    setEnviandoAjuda(true);
    setErroAjuda(false);
    try {
      await requestHelp(container.deps, { childId });
      setAjudaAberta(false);
      setAjudaEnviada(true);
    } catch {
      setErroAjuda(true);
    } finally {
      setEnviandoAjuda(false);
    }
  }

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      {laboratorio && !simples && preferencias.contraste !== 'alto' && !preferencias.baixoEstimulo && <Aurora />}
      <ScrollView
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => void atualizar()} />}
        contentContainerStyle={[styles.conteudo, !simples && styles.comAjuda]}>
        {!dados && dia.isError && <EstadoDaTela tipo="erro" onTentarDeNovo={() => void dia.refetch()} />}
        {!dados && !dia.isError && <Esqueleto variante="cartao" />}
        {dados && (
          <>
            {!simples && (
              <>
                <View style={styles.topo}>
                  <Texto papel="sobrelinha" cor="textoSuave" style={styles.data}>{dataPorExtenso(dados.date)}</Texto>
                  {saldo.data && <ContadorDePecas quantidade={saldo.data.available} />}
                  <Pressable
                    onLongPress={() => void trocarDePerfil()}
                    accessibilityRole="button"
                    accessibilityLabel="Trocar de perfil"
                    accessibilityHint="Volta para Quem vai usar"
                    accessibilityActions={[{ name: 'activate' }]}
                    onAccessibilityAction={() => void trocarDePerfil()}
                    style={[styles.avatar, { backgroundColor: cores.marcaSuave }]}>
                    <Mascote expressao="feliz" tamanho={36} nome={dados.child.robotName} cor={dados.child.robotColor} />
                  </Pressable>
                </View>
                <Texto papel="display" accessibilityRole="header">
                  {laboratorio ? 'Missões de hoje' : `Oi, ${dados.child.name}! O que vamos montar hoje?`}
                </Texto>
                {laboratorio && (
                  <View style={styles.estatisticas}>
                    <CartaoDeEstatistica valor={`${concluidas}/${itens.length}`} rotulo="missões concluídas" style={styles.estatistica} />
                    <CartaoDeEstatistica valor={propria} rotulo="por conta própria" style={styles.estatistica} />
                    <CartaoDeEstatistica valor={saldo.data ? String(saldo.data.available) : '—'} rotulo="peças disponíveis" style={styles.estatistica} />
                  </View>
                )}
              </>
            )}
            {dados.highlight ? (
              simples ? <DestaqueSimples item={dados.highlight} onAbrir={() => abrir(dados.highlight!)} /> : <Destaque item={dados.highlight} modo={dados.mode} onAbrir={() => abrir(dados.highlight!)} />
            ) : itens.length === 0 ? (
              <EstadoDaTela tipo="vazio" titulo="Dia livre!" texto="Que tal escolher algo da oficina?" />
            ) : (
              <EstadoDaTela tipo="vazio" titulo="Tudo em dia!" texto="As tarefas de hoje já foram feitas ou enviadas." />
            )}
            {!simples && (
              <>
                {!laboratorio && (
                  <Cartao style={styles.mensagem}>
                    <Mascote expressao="incentivo" tamanho={52} nome={dados.child.robotName} cor={dados.child.robotColor} />
                    <Texto papel="corpoForte" style={styles.flex}>{dados.child.robotName}: vamos montar nosso dia juntos!</Texto>
                  </Cartao>
                )}
                {PERIODOS.filter((periodo) => dados.periods[periodo.id].length > 0).map((periodo) => (
                  <View key={periodo.id} style={styles.periodo}>
                    <View style={styles.periodoTopo}>
                      <Texto papel="titulo2" accessibilityRole="header">{periodo.nome}</Texto>
                      {agora === periodo.id && <Texto papel="legenda" cor="textoSuave">Agora</Texto>}
                    </View>
                    {dados.periods[periodo.id].map((item) => laboratorio ? (
                      <Missao key={`${item.task.id}:${item.date}`} item={item} onAbrir={() => abrir(item)} />
                    ) : (
                      <Pressable key={`${item.task.id}:${item.date}`} accessibilityRole="button"
                        disabled={!podeAbrir(item)} onPress={() => abrir(item)}>
                        <ItemDaLinhaDoTempo titulo={item.task.title} icone={icone(item.task.icon)}
                          habilidade={item.task.skill} detalhe={detalhe(item)} status={estado(item)} />
                      </Pressable>
                    ))}
                  </View>
                ))}
                {dados.schoolEvents.length > 0 && <DaEscola compromissos={dados.schoolEvents} hoje={dados.date} />}
              </>
            )}
          </>
        )}
      </ScrollView>
      {dados && !simples && (
        <View pointerEvents="box-none" style={styles.ajuda}><BotaoDeAjuda onPedirAjuda={() => setAjudaAberta(true)} /></View>
      )}
      <AvisosDaCrianca />
      <Dialogo aberto={ajudaAberta} onFechar={() => setAjudaAberta(false)} titulo="Precisa de ajuda?"
        acoes={<><Botao onPress={() => void pedirAjuda()} disabled={enviandoAjuda}>Pedir ajuda</Botao><Botao estilo="fantasma" onPress={() => setAjudaAberta(false)}>Voltar</Botao></>}>
        <Texto>Vamos avisar um responsável. Ninguém perde nada por pedir ajuda.</Texto>
        {erroAjuda && <Texto cor="erro">Não conseguimos enviar agora. Tente novamente quando a conexão voltar.</Texto>}
      </Dialogo>
      <Dialogo aberto={ajudaEnviada} onFechar={() => setAjudaEnviada(false)} titulo="Pedido de ajuda enviado"
        acoes={<Botao onPress={() => setAjudaEnviada(false)}>Entendi</Botao>}>
        Pode respirar, ninguém perde nada por pedir ajuda.
      </Dialogo>
    </SafeAreaView>
  );
}

function podeAbrir(item: MyDayItem) {
  return !item.task.choices || item.occurrence?.choice !== undefined;
}

function Destaque({ item, modo, onAbrir }: { item: MyDayItem; modo: MyDay['mode']; onAbrir: () => void }) {
  const passo = item.occurrence?.stepIndex ?? 0;
  return (
    <View style={modo === 'atelie' ? styles.destaque : undefined}>
      <CartaoDeTarefa titulo={item.task.title} icone={icone(item.task.icon)} habilidade={item.task.skill}
        estado={estadoDoCartao(item)} feitas={passo} total={item.task.steps.length}
        passo={item.task.steps[passo]?.title} duracao={item.task.durationMinutes ? `${item.task.durationMinutes} min` : undefined}
        pecas={item.task.pieces} detalhe={detalhe(item)} onAcao={onAbrir} acaoDesabilitada={!podeAbrir(item)}
        rotuloAcao={item.situation === 'a_fazer' ? undefined : 'Continuar'} />
    </View>
  );
}

function DestaqueSimples({ item, onAbrir }: { item: MyDayItem; onAbrir: () => void }) {
  return (
    <Cartao style={styles.simples}>
      <Icone nome={icone(item.task.icon)} tamanho={112} />
      <Texto papel="titulo1" accessibilityRole="header">{item.task.title}</Texto>
      <Botao tamanho="grande" disabled={!podeAbrir(item)} onPress={onAbrir} style={styles.largo}>{item.occurrence && item.situation !== 'a_fazer' ? 'Continuar' : 'Começar'}</Botao>
    </Cartao>
  );
}

function Missao({ item, onAbrir }: { item: MyDayItem; onAbrir: () => void }) {
  const habilidade = useCoresDeHabilidade()[item.task.skill];
  return (
    <Cartao style={styles.missao}>
      <Icone nome={icone(item.task.icon)} tamanho={48} />
      <View style={styles.flex}>
        <Texto papel="corpoForte">{item.task.title}</Texto>
        <Texto papel="legenda" cor="textoSuave">{detalhe(item)}</Texto>
        {item.situation !== 'a_fazer' && <SeloStatus status={estado(item)} />}
      </View>
      {item.situation !== 'feita' && item.situation !== 'aguardando' && <Botao estilo="suave" tamanho="mini" disabled={!podeAbrir(item)} onPress={onAbrir}>{item.situation === 'a_fazer' ? 'Iniciar' : 'Continuar'}</Botao>}
      <View style={[styles.faixa, { backgroundColor: habilidade.forte }]} />
    </Cartao>
  );
}

function DaEscola({ compromissos, hoje }: { compromissos: SchoolEvent[]; hoje: string }) {
  const cores = useTokens();
  return (
    <Cartao style={styles.escola}>
      <View style={styles.periodoTopo}>
        <Icone nome="escola" tamanho={36} />
        <Texto papel="corpoForte" accessibilityRole="header">Da escola</Texto>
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

function Aurora() {
  const cores = useTokens();
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height={500}>
        <Defs>
          <RadialGradient id="aurora" cx="50%" cy="15%" rx="60%" ry="60%">
            <Stop offset="0" stopColor={cores.pecaSuave} stopOpacity="0.8" />
            <Stop offset="1" stopColor={cores.fundo} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#aurora)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: spacing[4], gap: spacing[4], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  comAjuda: { paddingBottom: 100 },
  topo: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing[2] },
  data: { flexGrow: 1, flexShrink: 1 },
  avatar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: pillRadius },
  estatisticas: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], alignItems: 'stretch' },
  estatistica: { flexGrow: 1, flexBasis: 96, minWidth: 96, alignSelf: 'stretch' },
  destaque: { marginTop: spacing[6] },
  simples: { alignItems: 'center', gap: spacing[4] },
  largo: { alignSelf: 'stretch' },
  mensagem: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  flex: { flex: 1, minWidth: 0 },
  periodo: { gap: spacing[2] },
  periodoTopo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[2] },
  missao: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing[3], overflow: 'hidden' },
  faixa: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  escola: { gap: spacing[2] },
  compromisso: { alignSelf: 'flex-start', paddingVertical: spacing[1], paddingHorizontal: spacing[3], borderRadius: pillRadius },
  ajuda: { position: 'absolute', right: 0, bottom: 0, width: 260, height: 90 },
});
