import {
  advanceStep, pauseTask, requestHelp, resumeTask, soundsEnabled, startTask, submitTask, timerDurationSeconds,
  type TaskOccurrence,
} from '@taskbot/domain';
import { pillRadius, spacing } from '@taskbot/design-tokens';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Botao, BotaoDeAjuda, Cartao, CartaoDeTarefa, Dialogo, Esqueleto, EstadoDaTela,
  Mascote, Texto, usePreferencias, useTokens, type EstadoDoCartao,
} from '@taskbot/ui-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { container } from '@/infra/container';
import { AvisosDaCrianca, useAvisosDaCrianca } from '@/infra/avisos-da-crianca';
import { chaveDoMeuDia, useMeuDia } from '@/infra/preferencias-da-crianca';
import { useCriancaDaSessao } from '@/infra/sessao';
import { LARGURA_MAXIMA } from '@/shared/layout';
import { icone } from '@/shared/textos';
import { carregarTarefa, type TarefaCarregada } from './consulta';

// Medidas do Figma no formato App, que os papéis dos tokens não têm
const TITULO = { family: 'title', size: 27, weight: 800, lineHeight: 1.1 } as const;
const TITULO_DO_FOCO = { family: 'title', size: 35, weight: 800, lineHeight: 1.1 } as const;
const RELOGIO = { family: 'title', size: 35, weight: 800, lineHeight: 1.1 } as const;
const RELOGIO_DO_FOCO = { family: 'title', size: 40, weight: 800, lineHeight: 1.1 } as const;

function estadoDoCartao(occurrence: TaskOccurrence | null): EstadoDoCartao {
  if (!occurrence || occurrence.status === 'a_fazer') return 'a_fazer';
  if (occurrence.status === 'pausada') return occurrence.helpRequested ? 'pausada_ajuda' : 'pausada';
  return occurrence.status;
}

/** A rota guarda a data prevista, que não muda quando a tarefa atravessa a meia-noite. */
export function TarefaScreen() {
  const params = useLocalSearchParams<{ taskId?: string; date?: string; escolhida?: string }>();
  const taskId = typeof params.taskId === 'string' ? params.taskId : '';
  const date = typeof params.date === 'string' ? params.date : '';
  const childId = useCriancaDaSessao();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: dia } = useMeuDia(childId);
  const sino = useAudioPlayer(require('@/assets/audio/sino.wav'));
  const bipe = useAudioPlayer(require('@/assets/audio/concluida.wav'));
  const cores = useTokens();
  const preferencias = usePreferencias();
  const { definirFoco } = useAvisosDaCrianca();
  const consulta = useQuery({
    queryKey: ['tarefa-guiada', childId, taskId, date],
    queryFn: () => carregarTarefa(container.deps, taskId, date, childId),
    enabled: !!taskId && /^\d{4}-\d{2}-\d{2}$/.test(date),
    refetchOnWindowFocus: false,
    refetchInterval: (query) => query.state.data?.occurrence?.status === 'aguardando' ? 5000 : false,
  });
  const [occurrence, setOccurrence] = useState<TaskOccurrence | null>(null);
  const atual = useRef<TaskOccurrence | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const bloqueado = useRef(false);
  const pausaPendente = useRef(false);
  const pausarAoTerminar = useRef<() => void>(() => undefined);
  const [erro, setErro] = useState('');
  const [foco, setFoco] = useState(false);
  const [ajudaAberta, setAjudaAberta] = useState(false);
  const [ajudaEnviada, setAjudaEnviada] = useState(false);
  const [revisando, setRevisando] = useState(false);
  const [relogioPausado, setRelogioPausado] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const relogio = useRef({ base: 0, desde: 0 });
  const entrada = useRef(false);
  const marcos = useRef({ inicio: false, metade: false, fim: false });
  const task = consulta.data?.task;
  const duracao = task && occurrence ? timerDurationSeconds(task, occurrence) : undefined;
  const alterarFoco = useCallback((ativo: boolean) => {
    definirFoco(ativo);
    setFoco(ativo);
  }, [definirFoco]);
  useEffect(() => () => definirFoco(false), [definirFoco]);
  const tocar = useCallback((player: AudioPlayer) => {
    const config = dia?.child.preferences;
    if (!config || !soundsEnabled(config)) return;
    player.volume = Math.max(0, Math.min(1, config.soundVolume));
    void player.seekTo(0).then(() => player.play()).catch(() => undefined);
  }, [dia?.child.preferences]);

  const tempoAtual = useCallback(() => {
    const { base, desde } = relogio.current;
    return Math.max(0, base + (desde ? (Date.now() - desde) / 1000 : 0));
  }, []);
  const pararRelogio = useCallback(() => {
    const tempo = Math.floor(duracao ? Math.min(tempoAtual(), duracao) : tempoAtual());
    relogio.current = { base: tempo, desde: 0 };
    setSegundos(tempo);
    return tempo;
  }, [duracao, tempoAtual]);
  const iniciarRelogio = useCallback((tempo: number) => {
    relogio.current = { base: tempo, desde: Date.now() };
    setSegundos(tempo);
  }, []);
  const guardar = useCallback((valor: TaskOccurrence) => {
    atual.current = valor;
    setOccurrence(valor);
    queryClient.setQueryData<TarefaCarregada>(['tarefa-guiada', childId, taskId, date], (antes) => antes ? { ...antes, occurrence: valor } : antes);
    void queryClient.invalidateQueries({ queryKey: chaveDoMeuDia(childId) });
  }, [childId, date, queryClient, taskId]);

  const executar = useCallback(async (acao: () => Promise<TaskOccurrence>) => {
    if (bloqueado.current) return null;
    bloqueado.current = true;
    setOcupado(true);
    setErro('');
    try {
      const valor = await acao();
      guardar(valor);
      return valor;
    } catch {
      setErro('Não conseguimos salvar agora. Quando a internet voltar, você continua de onde parou.');
      return null;
    } finally {
      bloqueado.current = false;
      setOcupado(false);
      if (pausaPendente.current) {
        pausaPendente.current = false;
        setTimeout(() => pausarAoTerminar.current(), 0);
      }
    }
  }, [guardar]);

  useEffect(() => {
    if (!consulta.data || entrada.current) return;
    entrada.current = true;
    const dados = consulta.data;
    void Promise.resolve().then(async () => {
      const existente = dados.occurrence;
      if (existente) {
        const limite = timerDurationSeconds(dados.task, existente);
        marcos.current = {
          inicio: false,
          metade: !!limite && existente.elapsedSeconds >= limite / 2,
          fim: !!limite && existente.elapsedSeconds >= limite,
        };
        atual.current = existente;
        setOccurrence(existente);
        setSegundos(existente.elapsedSeconds);
        if (existente.status === 'em_revisao') setRevisando(true);
        if (existente.status === 'em_andamento') iniciarRelogio(existente.elapsedSeconds);
      }
      if ((!existente || existente.status === 'a_fazer') && (!dados.task.choices || existente?.choice !== undefined)) {
        const valor = await executar(() => startTask(container.deps, { childId, taskId, date }));
        if (valor) iniciarRelogio(valor.elapsedSeconds);
      }
    });
  }, [childId, consulta.data, date, executar, iniciarRelogio, taskId]);

  useEffect(() => {
    const recebida = consulta.data?.occurrence;
    if (atual.current?.status !== 'aguardando' || !recebida || recebida.status === 'aguardando') return;
    void Promise.resolve().then(() => {
      if (recebida.status === 'em_revisao') setRevisando(true);
      if (recebida.status === 'feita') tocar(bipe);
      guardar(recebida);
    });
  }, [bipe, consulta.data?.occurrence, guardar, tocar]);

  useEffect(() => {
    if (occurrence?.status !== 'em_andamento' || relogioPausado || !duracao) return;
    const atualizar = () => setSegundos(Math.min(tempoAtual(), duracao));
    atualizar();
    const intervalo = setInterval(atualizar, preferencias.animar ? 250 : 1000);
    return () => clearInterval(intervalo);
  }, [duracao, occurrence?.status, occurrence?.stepIndex, preferencias.animar, relogioPausado, tempoAtual]);

  useEffect(() => {
    if (!duracao || occurrence?.status !== 'em_andamento') return;
    if (!marcos.current.inicio) {
      marcos.current.inicio = true;
      AccessibilityInfo.announceForAccessibility(`Relógio iniciado. Duração: ${Math.ceil(duracao / 60)} minutos.`);
    }
    if (segundos >= duracao / 2 && !marcos.current.metade) {
      marcos.current.metade = true;
      AccessibilityInfo.announceForAccessibility('Metade do tempo.');
    }
    if (segundos >= duracao && !marcos.current.fim) {
      marcos.current.fim = true;
      pararRelogio();
      AccessibilityInfo.announceForAccessibility('O tempo acabou. Termine no seu ritmo.');
      tocar(sino);
    }
  }, [duracao, occurrence?.status, pararRelogio, segundos, sino, tocar]);

  const pausar = useCallback(async () => {
    const atualizada = atual.current;
    if (!atualizada || atualizada.status !== 'em_andamento') return true;
    if (consulta.data && container.deps.clock.today(consulta.data.timezone) !== consulta.data.effectiveDate) {
      pararRelogio();
      return true;
    }
    const elapsedSeconds = pararRelogio();
    const valor = await executar(() => pauseTask(container.deps, { childId, taskId, date, elapsedSeconds }));
    if (!valor) setRelogioPausado(true);
    return !!valor;
  }, [childId, consulta.data, date, executar, pararRelogio, taskId]);
  useEffect(() => {
    pausarAoTerminar.current = () => void pausar();
  }, [pausar]);

  const voltar = useCallback(async () => {
    if (bloqueado.current) return;
    if (await pausar()) router.replace('/');
  }, [pausar, router]);

  useEffect(() => {
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
      if (foco) { alterarFoco(false); return true; }
      void voltar();
      return true;
    });
    return () => assinatura.remove();
  }, [alterarFoco, foco, voltar]);

  useEffect(() => {
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') {
        if (consulta.data && container.deps.clock.today(consulta.data.timezone) !== consulta.data.effectiveDate) {
          pararRelogio();
          router.replace('/');
          return;
        }
        if (bloqueado.current) pausaPendente.current = true;
        else void pausar();
      }
    });
    return () => assinatura.remove();
  }, [consulta.data, pararRelogio, pausar, router]);

  async function continuar() {
    const valor = await executar(() => resumeTask(container.deps, { childId, taskId, date }));
    if (valor) {
      setRelogioPausado(false);
      iniciarRelogio(valor.elapsedSeconds);
    }
  }

  async function iniciar() {
    const valor = await executar(() => startTask(container.deps, { childId, taskId, date }));
    if (valor) iniciarRelogio(valor.elapsedSeconds);
  }

  async function avancarOuEnviar() {
    if (!task || !occurrence || occurrence.status !== 'em_andamento') return;
    const ultima = task.steps.length === 0 || occurrence.stepIndex >= task.steps.length - 1;
    const elapsed = pararRelogio();
    const valor = await executar(() => ultima
      ? submitTask(container.deps, { childId, taskId, date })
      : advanceStep(container.deps, { childId, taskId, date, expectedStep: occurrence.stepIndex }));
    if (!valor) {
      if (!relogioPausado && (!duracao || elapsed < duracao)) iniciarRelogio(elapsed);
      return;
    }
    if (ultima) {
      alterarFoco(false);
      tocar(bipe);
    } else {
      marcos.current = { inicio: false, metade: false, fim: false };
      setRelogioPausado(false);
      iniciarRelogio(valor.elapsedSeconds);
    }
  }

  async function enviarAjuda() {
    if (!occurrence || occurrence.status === 'aguardando' || occurrence.status === 'feita') return;
    const elapsedSeconds = pararRelogio();
    const valor = await executar(() => requestHelp(container.deps, { childId, taskId, date, elapsedSeconds }));
    if (valor) {
      alterarFoco(false);
      setAjudaAberta(false);
      setAjudaEnviada(true);
    } else if (occurrence.status === 'em_andamento' && !relogioPausado && (!duracao || elapsedSeconds < duracao)) {
      iniciarRelogio(elapsedSeconds);
    }
  }

  function alternarRelogio() {
    if (relogioPausado) iniciarRelogio(segundos);
    else pararRelogio();
    setRelogioPausado(!relogioPausado);
  }

  const podeAjudar = occurrence && occurrence.status !== 'feita' && occurrence.status !== 'aguardando';
  const revisao = occurrence?.status === 'em_revisao';
  const finalizada = occurrence?.status === 'feita' || occurrence?.status === 'aguardando';
  const passo = occurrence?.stepIndex ?? 0;
  const ultima = !task || task.steps.length === 0 || passo >= task.steps.length - 1;
  const totalFeitas = revisando || revisao || finalizada ? task?.steps.length ?? 0 : passo;
  const progresso = duracao ? Math.max(0, 1 - Math.min(segundos, duracao) / duracao) : 0;

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: foco ? cores.superficie : cores.fundo }]}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <ScrollView contentContainerStyle={styles.conteudo}>
        {consulta.isLoading && <Esqueleto variante="cartao" />}
        {(consulta.isError || !taskId || !date) && <EstadoDaTela tipo="erro" texto="Não foi possível abrir esta tarefa." onTentarDeNovo={() => void consulta.refetch()} />}
        {task && (
          <>
            {!foco ? (
              <>
                <Texto papel="sobrelinha" cor="textoSuave">TAREFA GUIADA</Texto>
                <Texto papel={TITULO} accessibilityRole="header">Um passo de cada vez</Texto>
                <Botao estilo="fantasma" onPress={() => void voltar()} disabled={ocupado}>← Voltar ao dia</Botao>
                {params.escolhida === '1' && occurrence?.status === 'em_andamento' && <Texto papel="titulo2" accessibilityLiveRegion="polite">Boa escolha!</Texto>}
                <View style={styles.destaque}>
                  <CartaoDeTarefa titulo={task.title} icone={icone(task.icon)} habilidade={task.skill}
                    estado={estadoDoCartao(occurrence)} feitas={totalFeitas} total={task.steps.length}
                    passo={task.steps[passo]?.title} pecas={task.pieces}
                    duracao={task.durationMinutes ? `${task.durationMinutes} min` : undefined}
                    onAcao={() => void (!occurrence || occurrence.status === 'a_fazer' ? iniciar() : occurrence.status === 'pausada' || revisao ? continuar() : avancarOuEnviar())}
                    acaoDesabilitada={ocupado || !occurrence}
                    carimbo={occurrence?.status === 'feita' ? (occurrence.approvedBy ? 'aprovado' : 'concluido') : undefined}
                    rotuloAcao={occurrence?.status === 'pausada' ? (occurrence.helpRequested ? 'Voltar à tarefa' : 'Continuar') : occurrence?.status === 'em_andamento' ? (ultima ? 'Terminei' : 'Fiz este passo') : undefined} />
                </View>
                {task.steps.length > 0 && (
                  <Cartao style={styles.passos}>
                    <Texto papel="titulo2" accessibilityRole="header">Todos os passos</Texto>
                    {task.steps.map((etapa, indice) => (
                      <View key={indice} accessible accessibilityLabel={`Passo ${indice + 1}: ${etapa.title}, ${indice < totalFeitas ? 'feito' : indice === passo && !finalizada ? 'atual' : 'a fazer'}`}
                        style={[styles.passo, indice === passo && !finalizada && { backgroundColor: cores.marcaSuave }]}>
                        <View style={[styles.numero, { backgroundColor: indice < totalFeitas ? cores.feito : indice === passo ? cores.marca : cores.superficie2 }]}>
                          <Texto papel="corpoForte" cor={indice <= passo ? 'sobreMarca' : 'textoSuave'}>{indice < totalFeitas ? '✓' : String(indice + 1)}</Texto>
                        </View>
                        <Texto papel={indice === passo ? 'corpoForte' : 'corpo'} style={styles.flex}>{etapa.title}</Texto>
                      </View>
                    ))}
                  </Cartao>
                )}
              </>
            ) : (
              <View style={styles.foco}>
                <Mascote expressao="foco" tamanho={120} nome={dia?.child.robotName} cor={dia?.child.robotColor} />
                <Texto papel="sobrelinha" cor="textoSuave">MODO FOCO · NOTIFICAÇÕES PAUSADAS</Texto>
                <Texto papel={TITULO_DO_FOCO} accessibilityRole="header" style={styles.centralizado}>{task.steps[passo]?.title ?? task.title}</Texto>
              </View>
            )}
            {duracao && !finalizada && (
              <Cartao style={styles.relogio}>
                {!foco && <Texto papel="titulo2" accessibilityRole="header">Relógio</Texto>}
                <Anel foco={foco} duracao={duracao} segundos={segundos} progresso={progresso} />
                {segundos >= duracao && <Texto papel="corpoForte">O tempo acabou. Termine no seu ritmo.</Texto>}
                {!foco && occurrence?.status === 'em_andamento' && segundos < duracao && (
                  <Botao estilo="fantasma" onPress={alternarRelogio} style={styles.largo}>{relogioPausado ? 'Continuar relógio' : 'Pausar relógio'}</Botao>
                )}
                {!foco && occurrence?.status === 'em_andamento' && <Botao estilo="suave" onPress={() => alterarFoco(true)} style={styles.largo}>Modo foco</Botao>}
              </Cartao>
            )}
            {!duracao && !foco && occurrence?.status === 'em_andamento' && <Botao estilo="suave" onPress={() => alterarFoco(true)} style={styles.largo}>Modo foco</Botao>}
            {foco && occurrence?.status === 'em_andamento' && (
              <Botao tamanho="grande" onPress={() => void avancarOuEnviar()} disabled={ocupado} style={styles.largo}>{ultima ? 'Terminei' : 'Próximo passo →'}</Botao>
            )}
            {foco && <Botao estilo="fantasma" onPress={() => alterarFoco(false)}>Sair do foco</Botao>}
            {!!erro && <Texto accessibilityRole="alert" cor="erro">{erro}</Texto>}
            {!!erro && !occurrence && <Botao onPress={() => void iniciar()} disabled={ocupado}>Tentar de novo</Botao>}
            {task.choices && occurrence?.choice === undefined && <Texto>Esta tarefa precisa de uma escolha antes de começar.</Texto>}
          </>
        )}
      </ScrollView>
      {podeAjudar && <BotaoDeAjuda onPedirAjuda={() => setAjudaAberta(true)} />}
      <AvisosDaCrianca />
      <Dialogo aberto={ajudaAberta} onFechar={() => setAjudaAberta(false)} titulo="Precisa de ajuda?"
        acoes={<><Botao onPress={() => void enviarAjuda()} disabled={ocupado}>Pedir ajuda</Botao><Botao estilo="fantasma" onPress={() => setAjudaAberta(false)}>Voltar</Botao></>}>
        Vamos avisar um responsável. Ninguém perde nada por pedir ajuda.
      </Dialogo>
      <Dialogo aberto={ajudaEnviada} onFechar={() => setAjudaEnviada(false)} titulo="Pedido de ajuda enviado"
        acoes={<Botao onPress={() => setAjudaEnviada(false)}>Entendi</Botao>}>
        Pode respirar, ninguém perde nada por pedir ajuda.
      </Dialogo>
    </SafeAreaView>
  );
}

function Anel({ foco, duracao, segundos, progresso }: { foco: boolean; duracao: number; segundos: number; progresso: number }) {
  const cores = useTokens();
  const restante = Math.ceil(Math.max(0, duracao - segundos));
  const circulo = 2 * Math.PI * 90;
  return (
    <View accessible accessibilityLabel={`Relógio: ${Math.ceil(restante / 60)} minutos restantes`} style={styles.anel}>
      <Svg width={220} height={220} viewBox="0 0 220 220">
        <Circle cx={110} cy={110} r={90} fill="none" stroke={cores.trilho} strokeWidth={16} />
        <Circle cx={110} cy={110} r={90} fill="none" stroke={cores.marca} strokeWidth={16}
          strokeDasharray={`${circulo} ${circulo}`} strokeDashoffset={circulo * (1 - progresso)}
          rotation={-90} origin="110, 110" />
      </Svg>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.anelTexto}>
        <Texto papel={foco ? RELOGIO_DO_FOCO : RELOGIO}>{`${Math.floor(restante / 60)}:${String(restante % 60).padStart(2, '0')}`}</Texto>
        <Texto papel="legenda" cor="textoSuave">minutos restantes</Texto>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { gap: spacing[4], padding: spacing[4], paddingBottom: 100, width: '100%', maxWidth: LARGURA_MAXIMA, alignSelf: 'center' },
  destaque: { marginTop: spacing[6] },
  passos: { gap: spacing[2] },
  passo: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], padding: spacing[2], borderRadius: 16 },
  numero: { width: 36, height: 36, borderRadius: pillRadius, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  relogio: { gap: spacing[4], alignItems: 'center' },
  anel: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  anelTexto: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  largo: { alignSelf: 'stretch' },
  foco: { alignItems: 'center', gap: spacing[4], paddingTop: spacing[4] },
  centralizado: { textAlign: 'center' },
});
