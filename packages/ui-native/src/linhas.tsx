import { Pressable, StyleSheet, View } from "react-native";
import { minTouchTarget, pillRadius, radius, spacing } from "@taskbot/design-tokens";
import {
  AUTONOMIAS,
  type ItemDaLinhaDoTempoProps,
  type LinhaDeAprovacaoProps,
  type LinhaDeMissaoProps,
  type LinhaDeTarefaProps,
} from "@taskbot/ui/rotina";
import { AlternadorSegmentado } from "./alternador-segmentado";
import { Botao } from "./botao";
import { Nivel } from "./cartao-de-tarefa";
import { comAlfa, sombra, useAnelDeFoco } from "./estilos";
import { Icone } from "./icone";
import { useCoresDeHabilidade, usePreferencias, useTokens } from "./preferencias";
import { Carimbo, SeloDeAjuda, SeloStatus } from "./selos";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

/** Mesmo nome e props do `ItemDaLinhaDoTempo` de @taskbot/ui. Feito ganha o carimbo Concluído. */
export function ItemDaLinhaDoTempo({ titulo, icone, habilidade, detalhe, status }: ItemDaLinhaDoTempoProps) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const forte = useCoresDeHabilidade()[habilidade].forte;
  const feita = status === "feita";
  return (
    <View
      style={[
        styles.item,
        { backgroundColor: cores.superficie, borderRadius: radius[modo].item, boxShadow: sombra("itemLinhaDoTempo", cores) },
        feita && { paddingRight: 104 },
      ]}
    >
      <View style={[styles.faixa, { backgroundColor: forte }]} />
      <Icone nome={icone} tamanho={54} />
      <View style={[styles.texto, { gap: 2 }]}>
        <Texto papel={{ family: "title", size: 17, weight: modo === "atelie" ? 800 : 700, lineHeight: 1.15 }}>{titulo}</Texto>
        <Texto papel="legenda" cor="textoSuave">
          {detalhe}
        </Texto>
        <SeloStatus status={status} />
      </View>
      {feita && (
        <View style={styles.carimboTorto}>
          <Carimbo tipo="concluido" />
        </View>
      )}
    </View>
  );
}

/** Mesmo nome e props da `LinhaDeMissao` de @taskbot/ui (Laboratório). */
export function LinhaDeMissao({ horario, titulo, icone, habilidade, detalhe, nivel, acao, onIniciar }: LinhaDeMissaoProps) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const forte = useCoresDeHabilidade()[habilidade].forte;
  return (
    <View
      style={[
        styles.missao,
        {
          backgroundColor: comAlfa(cores.superficie, 0.74),
          borderColor: comAlfa(cores.superficie, 0.9),
          borderRadius: radius[modo].item,
          boxShadow: sombra("vidro", cores),
        },
      ]}
    >
      <View style={[styles.faixaReta, { backgroundColor: forte }]} />
      <Texto papel={{ family: "title", size: 15, weight: 500, lineHeight: 1.2 }} cor="textoSuave" style={styles.horario}>
        {horario}
      </Texto>
      <Icone nome={icone} tamanho={42} />
      <View style={[styles.texto, { gap: 2 }]}>
        <Texto papel={{ family: "title", size: 15, weight: 500, lineHeight: 1.2 }}>{titulo}</Texto>
        <Texto papel="legenda" cor="textoSuave">
          {detalhe}
        </Texto>
      </View>
      <Nivel nivel={nivel} cor={forte} />
      <View style={styles.acao}>
        {acao === "iniciar" && (
          <Botao estilo="suave" tamanho="mini" onPress={onIniciar}>
            Iniciar
          </Botao>
        )}
        {acao === "concluida" && <Carimbo tipo="concluido" />}
        {acao === "enviada" && <SeloStatus status="aguardando" texto="Enviada" />}
      </View>
    </View>
  );
}

/** Mesmo nome e props da `LinhaDeTarefa` de @taskbot/ui. As ações vêm em `acoes` (botões Mini). */
export function LinhaDeTarefa({ titulo, icone, detalhe, status, textoDoStatus, acoes }: LinhaDeTarefaProps) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  return (
    <View style={[styles.linha, { borderBottomColor: cores.borda }]}>
      <Icone nome={icone} tamanho={42} />
      <View style={[styles.texto, { gap: 1 }]}>
        <Texto papel="corpoForte">{titulo}</Texto>
        <Texto papel="legenda" cor="textoSuave">
          {detalhe}
        </Texto>
      </View>
      <View style={styles.acoes}>
        <SeloStatus status={status} texto={textoDoStatus} />
        {acoes}
      </View>
    </View>
  );
}

/** Caixa de 24 px com ✓; o `hitSlop` completa a área de toque até 48 px. */
function Caixa({ marcada, rotulo, onMudar }: { marcada: boolean; rotulo: string; onMudar: (marcada: boolean) => void }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const foco = useAnelDeFoco(cores);
  const folga = (minTouchTarget - 24) / 2;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={rotulo}
      aria-checked={marcada}
      onPress={() => onMudar(!marcada)}
      onFocus={foco.onFocus}
      onBlur={foco.onBlur}
      hitSlop={folga}
      style={[styles.caixa, { borderColor: marcada ? cores.marca : cores.textoSuave, backgroundColor: marcada ? cores.marca : cores.superficie }, foco.estilo]}
    >
      {marcada && (
        <Texto papel={{ family: "body", size: 15, weight: 800, lineHeight: 1 }} cor="sobreMarca">
          ✓
        </Texto>
      )}
    </Pressable>
  );
}

/** Mesmo nome e props da `LinhaDeAprovacao` de @taskbot/ui. Os botões citam a tarefa para o leitor de tela. */
export function LinhaDeAprovacao({
  titulo,
  icone,
  detalhe,
  autonomia,
  onAutonomia,
  pediuAjuda,
  selecionada,
  onSelecionar,
  onRevisar,
  onAprovar,
  acao,
}: LinhaDeAprovacaoProps) {
  const styles = useEstilos(estilos);
  const revisar = acao === "revisando" ? "Devolvendo…" : "Revisar juntos";
  const aprovar = acao === "aprovando" ? "Aprovando…" : "Aprovar";
  return (
    <View style={styles.aprovacao}>
      <Caixa marcada={selecionada} rotulo={`Selecionar ${titulo}`} onMudar={onSelecionar} />
      <Icone nome={icone} tamanho={42} />
      <View style={[styles.texto, { gap: 6 }]}>
        <Texto papel="corpoForte">{titulo}</Texto>
        <Texto papel="legenda" cor="textoSuave">
          {detalhe}
        </Texto>
        {pediuAjuda && <SeloDeAjuda />}
        <View style={styles.autonomia}>
          <AlternadorSegmentado legenda={`Como foi feita: ${titulo}`} ocultarLegenda compacto opcoes={AUTONOMIAS} valor={autonomia} onMudar={onAutonomia} />
        </View>
      </View>
      <View style={styles.acoes}>
        {onRevisar && (
          <Botao
            estilo="fantasma"
            tamanho="mini"
            carregando={acao === "revisando"}
            disabled={acao === "aprovando"}
            onPress={onRevisar}
            accessibilityLabel={`${revisar}: ${titulo}`}
          >
            {revisar}
          </Botao>
        )}
        <Botao
          tamanho="mini"
          icone={<Icone nome="check" />}
          carregando={acao === "aprovando"}
          disabled={acao === "revisando"}
          onPress={onAprovar}
          accessibilityLabel={`${aprovar}: ${titulo}`}
        >
          {aprovar}
        </Botao>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  texto: { flexGrow: 1, flexShrink: 1, flexBasis: 192, minWidth: 0, alignItems: "flex-start" },
  item: { flexDirection: "row", alignItems: "center", gap: spacing[3], minHeight: 74, paddingVertical: 11, paddingRight: 13, paddingLeft: 18 },
  faixa: { position: "absolute", left: 0, top: spacing[3], bottom: spacing[3], width: 6, borderTopRightRadius: pillRadius, borderBottomRightRadius: pillRadius },
  carimboTorto: { position: "absolute", right: 13, transform: [{ rotate: "12deg" }, { scale: 0.75 }] },
  missao: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 14,
    rowGap: spacing[2],
    minHeight: 62,
    paddingVertical: 10,
    paddingRight: 14,
    paddingLeft: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  faixaReta: { position: "absolute", left: 0, top: 0, bottom: 0, width: 5 },
  horario: { minWidth: 46, fontVariant: ["tabular-nums"] },
  acao: { flexDirection: "row", justifyContent: "flex-end", minWidth: 110, marginLeft: "auto" },
  linha: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing[3], paddingVertical: spacing[3], borderBottomWidth: 1 },
  acoes: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: spacing[2], marginLeft: "auto" },
  aprovacao: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 14, paddingVertical: 14 },
  autonomia: { width: 336, maxWidth: "100%" },
  caixa: { width: 24, height: 24, alignItems: "center", justifyContent: "center", borderWidth: 2, borderRadius: 5 },
});
