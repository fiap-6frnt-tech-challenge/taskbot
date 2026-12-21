import { StyleSheet, useWindowDimensions, View } from "react-native";
import { pillRadius, radius, spacing, type TypeRole, type TypeStyle } from "@taskbot/design-tokens";
import { CARTAO_DE_TAREFA, tituloDoPasso, type CartaoDeTarefaProps, type NivelDaHabilidade } from "@taskbot/ui/rotina";
import { Botao } from "./botao";
import { comAlfa, sombra } from "./estilos";
import { Icone, Mascote } from "./icone";
import { useCoresDeHabilidade, usePreferencias, useTokens } from "./preferencias";
import { BarraDeEtapas, Carimbo, EtiquetaHabilidade, SeloPeca, SeloStatus, type TipoCarimbo } from "./selos";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

/** Escondido do leitor de tela (o mascote e a fala são enfeite; o selo diz o estado). */
const enfeite = { importantForAccessibility: "no-hide-descendants", accessibilityElementsHidden: true } as const;

/**
 * Mesmo nome e props do `CartaoDeTarefa` de @taskbot/ui. Ateliê: cartão grande, passo atual, botão
 * grande e o mascote com fala. Laboratório (e pais): vidro, prazo, nível e carimbo embaixo.
 */
export function CartaoDeTarefa({
  titulo,
  icone,
  habilidade,
  estado,
  feitas,
  total,
  passo,
  duracao,
  pecas,
  detalhe,
  nivel,
  onAcao,
  acaoDesabilitada = false,
  rotuloAcao,
  carimbo,
  grande = false,
}: CartaoDeTarefaProps & { acaoDesabilitada?: boolean; rotuloAcao?: string; carimbo?: TipoCarimbo }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const forte = useCoresDeHabilidade()[habilidade].forte;
  // Tela estreita: o mascote encolhe e fica quase todo dentro do cartão, como no @container da web
  const larguraDaTela = useWindowDimensions().width;
  const estreita = larguraDaTela < 600;
  const atelie = modo === "atelie";
  // Ficha do componente: 36 no Ateliê e 26 no Laboratório. Nas telas de celular do Figma: 28 e 21
  const tituloDoCartao: TypeRole | TypeStyle = atelie
    ? grande || estreita
      ? { family: "title", size: grande ? 44 : 28, weight: 800, lineHeight: 1.05 }
      : "tituloTarefa"
    : grande || estreita
      ? { family: "title", size: grande ? 32 : 21, weight: 700, lineHeight: 1.15 }
      : "titulo1";
  const textos = CARTAO_DE_TAREFA[estado];
  const carimboEfetivo = carimbo ?? textos.carimbo;
  const acao = textos.acao?.[atelie ? "atelie" : "laboratorio"];
  const aviso = textos.aviso?.[atelie ? "atelie" : "laboratorio"];
  const legenda = textos.legenda ?? passo;
  const mascote = atelie ? (estreita ? { largura: 92, topo: -40, direita: -10 } : { largura: 134, topo: -50, direita: -58 }) : { largura: 58, topo: 14, direita: 16 };

  return (
    <View
      style={[
        styles.cartao,
        atelie
          ? { gap: spacing[4], paddingTop: spacing[6], paddingRight: 26, paddingBottom: 26, paddingLeft: 34, backgroundColor: cores.superficie }
          : { gap: 13, paddingTop: 18, paddingRight: 21, paddingBottom: 19, paddingLeft: 26, backgroundColor: comAlfa(cores.superficie, 0.74) },
        {
          borderColor: atelie ? "transparent" : comAlfa(cores.superficie, 0.9),
          borderRadius: radius[modo].taskCard,
          boxShadow: sombra(atelie ? "cartaoTarefa" : "vidro", cores),
        },
      ]}
    >
      <View style={[styles.faixa, atelie ? { top: 22, bottom: 28, width: 10 } : { top: spacing[4], bottom: spacing[4], width: 5 }, { backgroundColor: forte }]} />
      <View {...enfeite} style={[styles.mascote, { top: mascote.topo, right: mascote.direita }]}>
        {atelie && (
          <View style={[styles.areaDaFala, { right: mascote.largura - 2, width: Math.min(220, Math.max(100, larguraDaTela - 140)) }]}>
            <View style={[styles.fala, { backgroundColor: cores.texto }]}>
              <Texto papel="etiqueta" cor="superficie">
                {textos.fala}
              </Texto>
            </View>
          </View>
        )}
        <Mascote expressao={textos.mascote} tamanho={mascote.largura} flutuar />
      </View>

      <EtiquetaHabilidade habilidade={habilidade} />

      <View style={[styles.principal, { gap: atelie ? 19 : spacing[4] }]}>
        <Icone nome={icone} tamanho={atelie ? (grande ? 132 : 112) : 58} />
        <View style={[styles.texto, { gap: atelie ? 9 : spacing[1] }]}>
          <Texto
            accessibilityRole="header"
            papel={tituloDoCartao}
            style={!atelie && styles.longeDoMascote}
          >
            {titulo}
          </Texto>
          {!atelie && detalhe && (
            <Texto papel="legenda" cor="textoSuave">
              {detalhe}
            </Texto>
          )}
          <View style={[styles.meta, { gap: atelie ? 7 : spacing[2] }]}>
            {atelie && duracao && (
              <View style={[styles.duracao, { backgroundColor: cores.superficie2 }]}>
                <Texto papel="etiqueta">{`⏱ ${duracao}`}</Texto>
              </View>
            )}
            {atelie && <SeloPeca quantidade={pecas} />}
            <SeloStatus status={estado} />
            {!atelie && nivel && <Nivel nivel={nivel} cor={forte} />}
          </View>
        </View>
      </View>

      {atelie && total > 0 && (
        <View style={styles.passo}>
          <View>
            <Texto papel="titulo2">{tituloDoPasso(feitas, total)}</Texto>
            {legenda && (
              <Texto papel="legenda" cor="textoSuave">
                {legenda}
              </Texto>
            )}
          </View>
          {carimboEfetivo && (
            <View style={styles.carimboTorto}>
              <Carimbo tipo={carimboEfetivo} />
            </View>
          )}
        </View>
      )}

      {atelie && total === 0 && carimboEfetivo && <Carimbo tipo={carimboEfetivo} />}

      {total > 0 && (
        <View style={styles.largo}>
          <BarraDeEtapas feitas={feitas} total={total} habilidade={habilidade} />
        </View>
      )}

      {!atelie && carimboEfetivo && <Carimbo tipo={carimboEfetivo} />}

      {aviso && (
        <View style={[styles.aviso, { backgroundColor: cores.ajudaSuave }, atelie ? { paddingVertical: 11, paddingHorizontal: spacing[4], borderRadius: 18 } : { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 10 }]}>
          <Texto papel={atelie ? "corpoForte" : { family: "body", size: 14, weight: 600, lineHeight: 1.5 }} cor="ajuda">
            {aviso}
          </Texto>
        </View>
      )}

      {acao && (
        <Botao
          estilo={acao.estilo}
          tamanho={atelie || grande ? "grande" : "padrao"}
          icone={<Icone nome="check" />}
          onPress={onAcao}
          disabled={acaoDesabilitada}
          style={atelie || grande ? styles.largo : undefined}
        >
          {rotuloAcao ?? acao.rotulo}
        </Botao>
      )}
    </View>
  );
}

/** "Estudos · Nv 2 · Beta" e a barrinha da habilidade (enfeite: o texto já diz o nível). */
export function Nivel({ nivel, cor }: { nivel: NivelDaHabilidade; cor: string }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const progresso = Math.min(Math.max(nivel.progresso, 0), 1);
  return (
    <View style={styles.nivel}>
      <Texto papel="legenda" cor="textoSuave">
        {nivel.texto}
      </Texto>
      <View {...enfeite} style={[styles.trilho, { backgroundColor: cores.trilho }]}>
        <View style={[styles.preenchido, { width: `${Math.round(progresso * 100)}%`, backgroundColor: cor }]} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cartao: { borderWidth: 1, alignItems: "flex-start" },
  faixa: { position: "absolute", left: 0, borderTopRightRadius: pillRadius, borderBottomRightRadius: pillRadius },
  mascote: { position: "absolute" },
  // A área tem largura própria para o balão abraçar a fala: dentro do mascote ele só teria a largura dele
  areaDaFala: { position: "absolute", top: 23, alignItems: "flex-end" },
  fala: { paddingVertical: 6, paddingHorizontal: 13, borderRadius: 16, borderBottomRightRadius: 4 },
  principal: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  texto: { flex: 1, minWidth: 0, alignItems: "flex-start" },
  longeDoMascote: { marginRight: 40 },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", rowGap: 6 },
  duracao: { paddingVertical: 3, paddingHorizontal: spacing[3], borderRadius: pillRadius },
  // Ateliê: o carimbo fica torto à direita do passo, subindo um pouco, como no Figma
  passo: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", alignSelf: "stretch", gap: spacing[2] },
  carimboTorto: { marginTop: -12, marginRight: 36, marginLeft: "auto", transform: [{ rotate: "12deg" }] },
  aviso: { alignSelf: "stretch" },
  largo: { alignSelf: "stretch" },
  nivel: { gap: spacing[1] },
  trilho: { width: 140, height: 6, borderRadius: pillRadius, overflow: "hidden" },
  preenchido: { height: "100%", borderRadius: pillRadius },
});
