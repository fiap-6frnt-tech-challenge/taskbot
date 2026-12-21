import { getWorkshop, levelProgress, type EarnedAchievement, type RobotPiece, type Workshop } from '@taskbot/domain';
import { pillRadius, spacing } from '@taskbot/design-tokens';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import {
  Cartao, CartaoDeEstatistica, ContadorDePecas, ESTAGIOS, EstadoDaTela, Esqueleto, FAMILIA_EM_EQUIPE, HABILIDADES_DO_ROBO, Icone,
  ICONES_DAS_PECAS, NOMES_DOS_NIVEIS, ORDEM_DAS_RARAS, PaginaDoManual, Patente, PECAS_DO_ROBO, PecaRara, RoboMontado,
  SeloDeFamilia, Texto, useCoresDeHabilidade, useEstilos, useTokens, VitrineDoRobo,
} from '@taskbot/ui-native';
import { Children, useCallback, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisosDaCrianca } from '@/infra/avisos-da-crianca';
import { chaveDaOficina } from '@/infra/consultas';
import { container } from '@/infra/container';
import { useMeuDia } from '@/infra/preferencias-da-crianca';
import { useCriancaDaSessao } from '@/infra/sessao';
import { useTempoRealDaOficina } from '@/infra/tempo-real';
import { Aurora } from '@/shared/components/aurora';
import { PedidoDeAjuda } from '@/shared/components/pedido-de-ajuda';
import { LARGURA_MAXIMA } from '@/shared/layout';
import { ORDEM_DAS_HABILIDADES } from '@/shared/textos';
import {
  assinatura, descricaoDoRobo, ORDEM_DAS_PECAS, pecasEmOrdem, porContaPropria, proximaPeca, proximosNiveis, rarasGanhas, textoDoProgresso, tituloDoSelo,
} from './textos';

// Figma, formato App: 27/1.1 no Ateliê (como a Loja) e Display 32 no Laboratório
const TITULO = {
  atelie: { family: 'title', size: 27, weight: 800, lineHeight: 1.1 },
  laboratorio: { family: 'title', size: 32, weight: 700, lineHeight: 1.15 },
} as const;

const NOME_DO_NIVEL = { family: 'body', size: 14, weight: 400, lineHeight: 1.5 } as const;

export function OficinaScreen() {
  const styles = useEstilos(estilos);
  const childId = useCriancaDaSessao();
  const consultas = useQueryClient();
  const cores = useTokens();
  const { data: dia } = useMeuDia(childId);
  const oficina = useQuery({ queryKey: chaveDaOficina(childId), queryFn: () => getWorkshop(container.deps, { childId }) });
  const [atualizando, setAtualizando] = useState(false);

  useTempoRealDaOficina(dia?.child.familyId, childId);

  useFocusEffect(useCallback(() => {
    void consultas.invalidateQueries({ queryKey: chaveDaOficina(childId) });
  }, [childId, consultas]));

  async function atualizar() {
    setAtualizando(true);
    try {
      await consultas.refetchQueries({ queryKey: chaveDaOficina(childId), type: 'active' });
    } finally {
      setAtualizando(false);
    }
  }

  const dados = oficina.data;
  const simples = dia?.child.preferences.complexity === 'simples';
  const laboratorio = (dados?.robot.mode ?? dia?.mode) === 'laboratorio';
  const nome = dia?.child.name ?? '';

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <Aurora simples={simples} />
      <View style={styles.tela}>
        <ScrollView
          focusable
          refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => void atualizar()} />}
          contentContainerStyle={[styles.conteudo, !simples && styles.comAjuda]}>
          <View style={styles.cabecalho}>
            <Texto papel="sobrelinha" cor="textoSuave">{laboratorio ? 'ÁRVORE DE HABILIDADES' : 'MINHA OFICINA'}</Texto>
            <Texto papel={laboratorio ? TITULO.laboratorio : TITULO.atelie} accessibilityRole="header">
              {laboratorio ? `Projeto ${dados?.robot.name ?? ''}` : `Oficina de ${nome}`}
            </Texto>
            {dados && !laboratorio && !simples && <ContadorDePecas quantidade={dados.balance.available} />}
          </View>
          {!dados && oficina.isError && <EstadoDaTela tipo="erro" onTentarDeNovo={() => void oficina.refetch()} />}
          {!dados && !oficina.isError && <Esqueleto variante="cartao" />}
          {dados && (simples ? <OficinaSimples oficina={dados} nome={nome} />
            : laboratorio ? <Habilidades oficina={dados} nome={nome} /> : <Oficina oficina={dados} nome={nome} />)}
        </ScrollView>
        {dia && !simples && <PedidoDeAjuda childId={childId} />}
        <AvisosDaCrianca />
      </View>
    </SafeAreaView>
  );
}

function Vitrine({ oficina, legenda }: { oficina: Workshop; legenda: string }) {
  return (
    <VitrineDoRobo legenda={legenda}
      pecas={pecasEmOrdem(oficina.robot.pieces).map((p) => ({ habilidade: p.skill, nivel: p.level }))}
      robo={<RoboMontado estagio={oficina.stage} raras={rarasGanhas(oficina)} cor={oficina.robot.color} tamanho={140} descricao={descricaoDoRobo(oficina)} flutuar />} />
  );
}

/** Figma e gamificacao.md, seção 15: no modo simples, só o robô e a próxima peça. */
function OficinaSimples({ oficina, nome }: { oficina: Workshop; nome: string }) {
  const styles = useEstilos(estilos);
  const atelie = oficina.robot.mode === 'atelie';
  return (
    <>
      <Cartao style={styles.roboSimples}>
        <RoboMontado estagio={oficina.stage} raras={rarasGanhas(oficina)} cor={oficina.robot.color} tamanho={200} descricao={descricaoDoRobo(oficina)} flutuar />
        <Texto papel="titulo2">{`${oficina.robot.name}, ${atelie ? 'robô' : 'unidade'} de ${nome}`}</Texto>
      </Cartao>
      <ProximaPeca oficina={oficina} />
    </>
  );
}

function ProximaPeca({ oficina }: { oficina: Workshop }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const habilidades = useCoresDeHabilidade();
  const proxima = proximaPeca(oficina.robot.pieces);
  if (!proxima) {
    return <Cartao style={styles.secao}><Texto>Todas as peças chegaram ao último nível.</Texto></Cartao>;
  }
  const { peca, progresso } = proxima;
  const atelie = oficina.robot.mode === 'atelie';
  const seguinte = (peca.level + 1) as 2 | 3 | 4;
  const titulo = atelie ? `${PECAS_DO_ROBO[peca.skill]} · ${HABILIDADES_DO_ROBO[peca.skill]}` : HABILIDADES_DO_ROBO[peca.skill];
  const caminho = atelie
    ? `${ESTAGIOS.atelie[peca.level]}, a caminho de ${ESTAGIOS.atelie[seguinte]}`
    : `Nv ${seguinte} · ${NOMES_DOS_NIVEIS[peca.skill][seguinte]}`;
  return (
    <Cartao style={styles.secao}>
      <Texto papel="sobrelinha" cor="textoSuave" accessibilityRole="header">PRÓXIMA PEÇA</Texto>
      <View style={styles.proxima} accessible accessibilityLabel={`${titulo}. ${caminho}${atelie ? '' : `. ${textoDoProgresso(progresso.current, progresso.goal)}`}`}>
        <Icone nome={ICONES_DAS_PECAS[peca.skill]} tamanho={56} />
        <View style={styles.flex}>
          <Texto papel="titulo2">{titulo}</Texto>
          <Texto cor="textoSuave">{caminho}</Texto>
        </View>
      </View>
      <View style={[styles.trilho, { backgroundColor: cores.trilho }]}>
        <View style={[styles.preenchimento, { width: `${(progresso.current / progresso.goal) * 100}%`, backgroundColor: habilidades[peca.skill].forte }]} />
      </View>
      {!atelie && <Texto papel="legenda" cor="textoSuave">{textoDoProgresso(progresso.current, progresso.goal)}</Texto>}
    </Cartao>
  );
}

function Oficina({ oficina, nome }: { oficina: Workshop; nome: string }) {
  const styles = useEstilos(estilos);
  const patentes = oficina.achievements.filter((a) => a.kind === 'nivel');
  return (
    <>
      <Vitrine oficina={oficina} legenda={`${oficina.robot.name}, robô de ${nome}`} />
      <Secao titulo="Minha pasta de patentes" grande contagem={`${patentes.length} de 12 patentes`}>
        <View style={styles.grade}>
          {patentes.map((p) => p.kind === 'nivel' && (
            <Patente key={p.key} style={styles.patente} estado="ganha" habilidade={p.skill} nivel={p.level} numero={p.number} assinatura={assinatura(nome, p.earnedAt, oficina.timezone)} />
          ))}
          {proximosNiveis(oficina).map((n) => <Patente key={`${n.skill}:${n.level}`} style={styles.patente} estado="bloqueada" />)}
        </View>
      </Secao>
      <Colunas>
        <ComoCresce nomeDoRobo={oficina.robot.name} />
        <PecasRaras oficina={oficina} />
        <SelosDeFamilia oficina={oficina} />
      </Colunas>
    </>
  );
}

function Habilidades({ oficina, nome }: { oficina: Workshop; nome: string }) {
  const styles = useEstilos(estilos);
  const pecas = pecasEmOrdem(oficina.robot.pieces);
  const estaveis = pecas.filter((p) => p.level >= 3).length;
  const paginas = oficina.achievements.filter((a) => a.kind === 'nivel');
  const abertas = [
    ...ORDEM_DAS_PECAS.map((skill) => ({ skill, level: 1 })),
    ...paginas.flatMap((p) => (p.kind === 'nivel' ? [{ skill: p.skill, level: p.level }] : [])),
  ].sort((a, b) => ORDEM_DAS_PECAS.indexOf(a.skill) - ORDEM_DAS_PECAS.indexOf(b.skill) || a.level - b.level);
  return (
    <>
      <View style={styles.estatisticas}>
        <CartaoDeEstatistica valor={porContaPropria(pecas)} rotulo="por conta própria" style={styles.estatistica} />
        <CartaoDeEstatistica valor={`${estaveis}/4`} rotulo="módulos estáveis" style={styles.estatistica} />
        <CartaoDeEstatistica valor={String(oficina.balance.available)} rotulo="peças" style={styles.estatistica} />
      </View>
      <Vitrine oficina={oficina} legenda={`${oficina.robot.name}, unidade de ${nome}`} />
      <Colunas>
        {ORDEM_DAS_HABILIDADES.flatMap((skill) => pecas.filter((p) => p.skill === skill)).map((peca) => <ArvoreDaHabilidade key={peca.skill} peca={peca} />)}
      </Colunas>
      <Secao titulo={`Manual técnico do ${oficina.robot.name}`} contagem={`${abertas.length} de 16 páginas`}>
        <View style={styles.grade}>
          {abertas.map((p) => <PaginaDoManual key={`${p.skill}:${p.level}`} habilidade={p.skill} nivel={p.level as 1 | 2 | 3 | 4} aberta />)}
          {proximosNiveis(oficina).map((p) => <PaginaDoManual key={`${p.skill}:${p.level}`} habilidade={p.skill} nivel={p.level} aberta={false} />)}
        </View>
      </Secao>
      <Colunas>
        <PecasRaras oficina={oficina} />
        <SelosDeFamilia oficina={oficina} />
      </Colunas>
    </>
  );
}

function ArvoreDaHabilidade({ peca }: { peca: RobotPiece }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const forte = useCoresDeHabilidade()[peca.skill].forte;
  const progresso = levelProgress(peca.xp, peca.level);
  return (
    <Cartao style={styles.arvore}>
      <Icone nome={ICONES_DAS_PECAS[peca.skill]} tamanho={40} />
      <View>
        <Texto papel="titulo2" accessibilityRole="header">{HABILIDADES_DO_ROBO[peca.skill]}</Texto>
        <Texto papel="legenda" cor="textoSuave">{PECAS_DO_ROBO[peca.skill]}</Texto>
      </View>
      {([1, 2, 3, 4] as const).map((nivel) => {
        const nomeDoNivel = NOMES_DOS_NIVEIS[peca.skill][nivel];
        if (nivel <= peca.level) {
          return (
            <View key={nivel} accessible accessibilityLabel={`Nv ${nivel}, desbloqueado: ${nomeDoNivel}`} style={[styles.nivel, { backgroundColor: cores.feitoSuave }]}>
              <Texto papel="etiqueta">Nv {nivel} · desbloqueado</Texto>
              <Texto papel={NOME_DO_NIVEL}>{nomeDoNivel}</Texto>
            </View>
          );
        }
        if (nivel === peca.level + 1 && progresso) {
          return (
            <View key={nivel} accessible accessibilityLabel={`Nv ${nivel}, em progresso: ${nomeDoNivel}. ${progresso.current} de ${progresso.goal} XP`}
              style={[styles.nivel, styles.emProgresso, { backgroundColor: cores.marcaSuave, borderColor: cores.marca }]}>
              <Texto papel="etiqueta">Nv {nivel} · em progresso</Texto>
              <Texto papel={NOME_DO_NIVEL}>{nomeDoNivel}</Texto>
              <View style={[styles.trilho, { backgroundColor: cores.trilho }]}>
                <View style={[styles.preenchimento, { width: `${(progresso.current / progresso.goal) * 100}%`, backgroundColor: forte }]} />
              </View>
              <Texto papel="legenda" cor="textoSuave">{textoDoProgresso(progresso.current, progresso.goal)}</Texto>
            </View>
          );
        }
        return (
          <View key={nivel} accessible accessibilityLabel={`Nv ${nivel}, bloqueado: ${nomeDoNivel}`} style={[styles.nivel, { backgroundColor: cores.superficie2 }]}>
            <Texto papel="etiqueta" cor="textoSuave">Nv {nivel} · bloqueado</Texto>
            <Texto papel={NOME_DO_NIVEL} cor="textoSuave">{nomeDoNivel}</Texto>
          </View>
        );
      })}
    </Cartao>
  );
}

function ComoCresce({ nomeDoRobo }: { nomeDoRobo: string }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const etiquetas = [
    { texto: 'Por conta própria +25', fundo: cores.feitoSuave },
    { texto: 'Com lembrete +12', fundo: cores.marcaSuave },
    { texto: 'Com ajuda +6', fundo: cores.ajudaSuave },
  ];
  return (
    <Secao titulo={`Como o ${nomeDoRobo} cresce`}>
      <Texto>Toda tarefa terminada dá peças para a loja. O que faz cada parte do robô crescer é o jeito que você fez:</Texto>
      <View style={styles.etiquetas}>
        {etiquetas.map((e) => (
          <View key={e.texto} style={[styles.etiqueta, { backgroundColor: e.fundo }]}>
            <Texto papel="etiqueta">{e.texto}</Texto>
          </View>
        ))}
      </View>
      <Texto papel="legenda" cor="textoSuave">Nenhuma conquista se perde. Pedir ajuda também conta.</Texto>
    </Secao>
  );
}

function PecasRaras({ oficina }: { oficina: Workshop }) {
  const ganhas = rarasGanhas(oficina);
  return (
    <Secao titulo="Peças raras">
      {ORDEM_DAS_RARAS.map((rara) => <PecaRara key={rara} peca={rara} ganha={ganhas.includes(rara)} />)}
    </Secao>
  );
}

function SelosDeFamilia({ oficina }: { oficina: Workshop }) {
  const styles = useEstilos(estilos);
  const selos: EarnedAchievement[] = oficina.achievements.filter((a) => a.kind === 'selo');
  return (
    <Secao titulo="Selos de família">
      {selos.length === 0 && oficina.pendingSeals.length === 0 ? (
        <Texto cor="textoSuave">Quando a família combinar uma experiência que vira selo, ela aparece aqui.</Texto>
      ) : (
        <View style={styles.selos}>
          {selos.map((selo) => (
            <SeloDeFamilia key={selo.key} ganho titulo={tituloDoSelo(selo)}
              {...(selo.key === 'selo:familia_em_equipe' ? { descricao: FAMILIA_EM_EQUIPE.descricao } : {})} />
          ))}
          {oficina.pendingSeals.map((r) => <SeloDeFamilia key={r.id} ganho={false} titulo={r.title} />)}
        </View>
      )}
    </Secao>
  );
}

function Secao({ titulo, contagem, grande, children }: { titulo: string; contagem?: string; grande?: boolean; children: ReactNode }) {
  const styles = useEstilos(estilos);
  return (
    <Cartao style={styles.secao}>
      <View style={styles.topoDaSecao}>
        <Texto papel={grande ? 'titulo1' : 'titulo2'} accessibilityRole="header" style={styles.flex}>{titulo}</Texto>
        {contagem && <Texto papel="legenda" cor="textoSuave">{contagem}</Texto>}
      </View>
      {children}
    </Cartao>
  );
}

function Colunas({ children }: { children: ReactNode }) {
  const styles = useEstilos(estilos);
  const { width } = useWindowDimensions();
  const duas = Math.min(width, LARGURA_MAXIMA) >= 640;
  if (!duas) return <View style={styles.colunas}>{children}</View>;
  return <View style={[styles.colunas, styles.duasColunas]}>{Children.map(children, (filho) => <View style={styles.coluna}>{filho}</View>)}</View>;
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: spacing[4], gap: spacing[5], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  comAjuda: { paddingBottom: 100 },
  cabecalho: { gap: spacing[1], alignItems: 'flex-start' },
  flex: { flex: 1, minWidth: 0 },
  estatisticas: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], alignItems: 'stretch' },
  estatistica: { flexGrow: 1, flexBasis: 96, minWidth: 96, alignSelf: 'stretch' },
  secao: { padding: spacing[5], gap: spacing[3] },
  roboSimples: { padding: spacing[5], gap: spacing[3], alignItems: 'center' },
  proxima: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  topoDaSecao: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing[2] },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[4] },
  patente: { flexGrow: 1, flexBasis: 260, maxWidth: 360 },
  colunas: { gap: spacing[5] },
  duasColunas: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
  coluna: { flexGrow: 1, flexBasis: 300, minWidth: 0 },
  arvore: { padding: spacing[5], gap: 10 },
  nivel: { gap: spacing[1], paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
  emProgresso: { borderWidth: 1.5 },
  trilho: { height: 10, borderRadius: pillRadius, overflow: 'hidden' },
  preenchimento: { height: '100%', borderRadius: pillRadius },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  etiqueta: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: pillRadius },
  selos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', rowGap: spacing[4] },
});
