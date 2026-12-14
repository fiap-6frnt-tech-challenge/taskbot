import { getRobotPanel, getTodayBoard, getWeekBoard, type ChildWeek, type RobotColor, type RobotPanel, type TodayBoard } from '@taskbot/domain';
import { pillRadius, spacing } from '@taskbot/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Botao,
  Cartao,
  CartaoDeEstatistica,
  EstadoDaTela,
  Esqueleto,
  Icone,
  LinhaDeTarefa,
  Mascote,
  Texto,
  fundoPressionado,
  useAnelDeFoco,
  useCoresDeHabilidade,
  useTokens,
} from '@taskbot/ui-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { chaveDaFamilia } from '@/infra/consultas';
import { container } from '@/infra/container';
import { useResponsavelDaSessao, useSessao } from '@/infra/sessao';
import { useFila } from '@/modules/fila';
import { ALTURA_DAS_ABAS, LARGURA_MAXIMA } from '@/shared/layout';
import { HABILIDADES, icone, INTERFACES, NIVEIS, ORDEM_DAS_HABILIDADES, PECAS, periodoDaSemana } from '@/shared/textos';
import { detalheDaLinha, statusDaLinha, textoDoDominio, textoDoStatus } from './textos';

// Figma, formato App (o papel `display` tem 32)
const TITULO = { family: 'title', size: 30, weight: 700, lineHeight: 1.15 } as const;

// Versão compacta do painel da web (S2-05): sem as barras da semana e sem as ações das linhas, como no Figma App
export function PainelScreen() {
  const { familyId } = useResponsavelDaSessao();
  const cores = useTokens();
  const { data: semana, isError, refetch } = useQuery({
    queryKey: [...chaveDaFamilia(familyId), 'semana'],
    queryFn: () => getWeekBoard(container.deps, { familyId }),
  });
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const crianca = semana?.find((c) => c.childId === escolhida) ?? semana?.[0];

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {isError && !semana && <EstadoDaTela tipo="erro" onTentarDeNovo={() => void refetch()} />}
        {!isError && !semana && <Esqueleto variante="cartao" />}
        {semana && !crianca && (
          <EstadoDaTela tipo="sem_itens" titulo="Nenhuma criança na família ainda" texto="Cadastre as crianças na área da família, na web, para acompanhar a semana delas aqui." />
        )}
        {semana && crianca ? <Semana semana={semana} crianca={crianca} onEscolher={setEscolhida} /> : <EntregarParaCrianca />}
      </ScrollView>
    </SafeAreaView>
  );
}

function Semana({ semana, crianca, onEscolher }: { semana: ChildWeek[]; crianca: ChildWeek; onEscolher: (id: string) => void }) {
  const { familyId } = useResponsavelDaSessao();
  const router = useRouter();
  const alvo = { familyId, childId: crianca.childId };
  const { data: hoje } = useQuery({ queryKey: [...chaveDaFamilia(familyId), 'hoje', crianca.childId], queryFn: () => getTodayBoard(container.deps, alvo) });
  const { data: robo } = useQuery({ queryKey: [...chaveDaFamilia(familyId), 'robo', crianca.childId], queryFn: () => getRobotPanel(container.deps, alvo) });
  const dia = crianca.days.find((d) => d.date === crianca.today);
  const inicio = crianca.days[0]?.date;
  const fim = crianca.days.at(-1)?.date;
  const naFila = useFila(familyId).data?.awaiting.filter((i) => i.occurrence.childId === crianca.childId).length ?? 0;

  return (
    <>
      <View style={styles.cabecalho}>
        {inicio && fim && (
          <Texto papel="sobrelinha" cor="textoSuave">
            {`SEMANA · ${periodoDaSemana(inicio, fim)}`.toUpperCase()}
          </Texto>
        )}
        <Texto papel={TITULO} accessibilityRole="header">
          Semana de {crianca.name}
        </Texto>
        {semana.length > 1 && (
          <View accessibilityRole="radiogroup" accessibilityLabel="Escolher criança" style={styles.criancas}>
            {semana.map((c) => (
              <PilulaDaCrianca key={c.childId} nome={c.name} cor={c.robotColor} escolhida={c.childId === crianca.childId} onPress={() => onEscolher(c.childId)} />
            ))}
          </View>
        )}
      </View>
      <EntregarParaCrianca />

      <View style={styles.numeros}>
        <CartaoDeEstatistica valor={String(dia?.feito ?? 0)} rotulo="Feitas hoje" tom="feito" style={styles.numero} />
        <CartaoDeEstatistica valor={String(dia?.aguardando ?? 0)} rotulo="Aguardando você" tom="aguardando" style={styles.numero} />
        <CartaoDeEstatistica valor={String(dia?.pendente ?? 0)} rotulo="Pendentes" style={styles.numero} />
        <CartaoDeEstatistica valor={String(hoje?.summary.pediuAjuda ?? 0)} rotulo="Pediu ajuda" tom="ajuda" style={styles.numero} />
      </View>

      {naFila > 0 && (
        <Botao icone={<Icone nome="check" />} onPress={() => router.navigate('/fila')} style={styles.largo}>
          {`Confirmar na fila (${naFila})`}
        </Botao>
      )}

      {hoje ? <Hoje nome={crianca.name} hoje={hoje} /> : <Esqueleto variante="lista" />}
      {robo && <Robo nome={crianca.name} robo={robo} />}
    </>
  );
}

function PilulaDaCrianca({ nome, cor, escolhida, onPress }: { nome: string; cor: RobotColor; escolhida: boolean; onPress: () => void }) {
  const cores = useTokens();
  const foco = useAnelDeFoco(cores);
  const fundo = escolhida ? cores.marcaSuave : cores.superficie;
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={escolhida}
      accessibilityLabel={nome}
      onPress={onPress}
      onFocus={foco.onFocus}
      onBlur={foco.onBlur}
      style={({ pressed }) => [
        styles.pilula,
        { backgroundColor: pressed ? fundoPressionado(fundo, cores) : fundo, borderColor: escolhida ? cores.marca : cores.borda },
        foco.estilo,
      ]}>
      <Mascote expressao="feliz" tamanho={32} cor={cor} />
      <Texto papel="corpoForte">{nome}</Texto>
    </Pressable>
  );
}

function Hoje({ nome, hoje }: { nome: string; hoje: TodayBoard }) {
  return (
    <Cartao>
      <Texto papel="titulo2" accessibilityRole="header">
        Hoje, {nome}
      </Texto>
      {hoje.items.length === 0 ? (
        <Texto cor="textoSuave" style={styles.vazio}>
          Nenhuma tarefa hoje.
        </Texto>
      ) : (
        hoje.items.map((item) => (
          <LinhaDeTarefa
            key={`${item.task.id}:${item.date}`}
            titulo={item.choice?.title ?? item.task.title}
            icone={icone(item.choice?.icon ?? item.task.icon)}
            detalhe={detalheDaLinha(item, hoje.date)}
            status={statusDaLinha(item)}
            textoDoStatus={textoDoStatus(item)}
          />
        ))
      )}
    </Cartao>
  );
}

function Robo({ nome, robo }: { nome: string; robo: RobotPanel }) {
  const cores = useTokens();
  const habilidades = useCoresDeHabilidade();
  const pecas = ORDEM_DAS_HABILIDADES.map((skill) => robo.pieces.find((p) => p.skill === skill)).filter((p) => p !== undefined);
  return (
    <>
      <Cartao style={styles.robo}>
        <Mascote expressao="feliz" tamanho={72} nome={robo.name} cor={robo.color} />
        <View style={styles.textos}>
          <Texto papel="titulo2" accessibilityRole="header">
            {robo.name}, robô de {nome}
          </Texto>
          <Texto papel="legenda" cor="textoSuave">
            Interface: {INTERFACES[robo.mode]} · {robo.fixed ? 'fixada pelo responsável' : 'automática pela idade'}
          </Texto>
        </View>
      </Cartao>
      <Cartao style={styles.pecas}>
        <Texto papel="titulo2" accessibilityRole="header">
          Peças por autonomia
        </Texto>
        {pecas.map((p) => (
          <View
            key={p.skill}
            accessible
            accessibilityLabel={`${HABILIDADES[p.skill]}: ${PECAS[p.skill]}, ${NIVEIS[robo.mode][p.level]}. ${textoDoDominio(p.mastery)}`}
            style={styles.peca}>
            <View style={styles.pecaTopo}>
              <Texto papel="corpoForte">{HABILIDADES[p.skill]}</Texto>
              <Texto papel="legenda" cor="textoSuave">
                {PECAS[p.skill]} · {NIVEIS[robo.mode][p.level]}
              </Texto>
            </View>
            <View style={[styles.trilho, { backgroundColor: cores.trilho }]}>
              <View
                style={[
                  styles.preenchimento,
                  { backgroundColor: habilidades[p.skill].forte, width: `${p.mastery ? (p.mastery.own / p.mastery.total) * 100 : 0}%` },
                ]}
              />
            </View>
            <Texto papel="legenda" cor="textoSuave">
              {textoDoDominio(p.mastery)}
            </Texto>
          </View>
        ))}
      </Cartao>
    </>
  );
}

function EntregarParaCrianca() {
  const { entregarParaCrianca } = useSessao();
  const [entregando, setEntregando] = useState(false);
  const [falhou, setFalhou] = useState(false);

  async function entregar() {
    setEntregando(true);
    setFalhou(false);
    // Deu certo: a guarda leva a "Quem vai usar?" e esta tela sai
    if (!(await entregarParaCrianca())) {
      setFalhou(true);
      setEntregando(false);
    }
  }

  return (
    <View style={styles.entregar}>
      {/* O token do responsável sai do aparelho; a criança entra pelo perfil e pelo PIN (ADR-003) */}
      <Botao estilo="suave" carregando={entregando} onPress={() => void entregar()} style={styles.inicio}>
        {entregando ? 'Entregando…' : 'Entregar para a criança'}
      </Botao>
      {falhou && (
        <Texto cor="erro" accessibilityLiveRegion="polite">
          Não conseguimos falar com o servidor agora. Tente de novo daqui a pouco.
        </Texto>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, paddingBottom: ALTURA_DAS_ABAS },
  conteudo: { gap: spacing[4], padding: spacing[4], paddingBottom: spacing[10], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  cabecalho: { gap: spacing[3] },
  criancas: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  pilula: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], minHeight: 48, paddingVertical: spacing[1], paddingLeft: spacing[2], paddingRight: spacing[4], borderWidth: 2, borderRadius: pillRadius },
  numeros: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  numero: { alignSelf: 'stretch', flexGrow: 1, flexBasis: 140 },
  largo: { alignSelf: 'stretch' },
  inicio: { alignSelf: 'flex-start' },
  vazio: { paddingTop: spacing[3] },
  robo: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  textos: { flex: 1, gap: spacing[1] },
  pecas: { gap: spacing[4] },
  peca: { gap: spacing[1] },
  pecaTopo: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing[2] },
  trilho: { height: 10, borderRadius: pillRadius, overflow: 'hidden' },
  preenchimento: { height: '100%', borderRadius: pillRadius },
  entregar: { gap: spacing[2] },
});
