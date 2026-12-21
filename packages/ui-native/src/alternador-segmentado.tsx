import { Pressable, StyleSheet, View } from "react-native";
import { focusRing, spacing } from "@taskbot/design-tokens";
import { fundoPressionado, useAnelDeFoco } from "./estilos";
import { useTokens } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

export interface AlternadorSegmentadoProps<T extends string> {
  legenda: string;
  /** 2 a 4 opções. */
  opcoes: readonly { valor: T; rotulo: string }[];
  valor: T;
  onMudar: (valor: T) => void;
  descricao?: string;
  /** Esconde a legenda na tela quando o texto ao lado já explica; o leitor de tela continua lendo. */
  ocultarLegenda?: boolean;
  compacto?: boolean;
}

const rotuloDePreferencia = { family: "body", size: 16, weight: 600, lineHeight: 1.5 } as const;
const rotuloCompacto = { family: "body", size: 14, weight: 600, lineHeight: 1.3 } as const;

function Segmento({ rotulo, escolhido, primeiro, compacto, onPress }: { rotulo: string; escolhido: boolean; primeiro: boolean; compacto?: boolean; onPress: () => void }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  // O anel fica por dentro do segmento, para não ser cortado pela borda do grupo
  const foco = useAnelDeFoco(cores, -focusRing.width);
  const fundo = escolhido ? cores.marca : cores.superficie;
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={escolhido}
      onPress={onPress}
      onFocus={foco.onFocus}
      onBlur={foco.onBlur}
      style={({ pressed }) => [
        styles.segmento,
        { backgroundColor: pressed && !escolhido ? fundoPressionado(fundo, cores) : fundo, borderColor: cores.borda },
        !primeiro && styles.separado,
        compacto && styles.segmentoCompacto,
        foco.estilo,
      ]}
    >
      <Texto papel={compacto ? rotuloCompacto : rotuloDePreferencia} cor={escolhido ? "sobreMarca" : "texto"} style={[styles.encolhe, compacto && styles.centro]}>
        {rotulo}
      </Texto>
    </Pressable>
  );
}

/** Grupo de rádio com cara de segmentos (Figma: Preferências). O escolhido fica cheio da marca. */
export function AlternadorSegmentado<T extends string>({ legenda, descricao, opcoes, valor, onMudar, ocultarLegenda, compacto }: AlternadorSegmentadoProps<T>) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  return (
    <View style={styles.grupo}>
      {!ocultarLegenda && (
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Texto papel={rotuloDePreferencia}>{legenda}</Texto>
          {descricao && (
            <Texto papel={{ family: "body", size: 13, weight: 400, lineHeight: 1.4 }} cor="textoSuave">
              {descricao}
            </Texto>
          )}
        </View>
      )}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={descricao ? `${legenda}. ${descricao}` : legenda}
        style={[styles.segmentos, compacto && styles.segmentosCompactos, { borderColor: cores.borda }]}
      >
        {opcoes.map((opcao, i) => (
          <Segmento key={opcao.valor} rotulo={opcao.rotulo} escolhido={opcao.valor === valor} primeiro={i === 0} compacto={compacto} onPress={() => onMudar(opcao.valor)} />
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: 6 },
  segmentos: {
    flexDirection: "row",
    alignSelf: "flex-start",
    maxWidth: "100%",
    overflow: "hidden",
    borderWidth: 1,
    // Raio de 10 px, sem token (DESIGN.md, seção 9)
    borderRadius: 10,
  },
  segmento: {
    flexShrink: 1,
    justifyContent: "center",
    minHeight: 46,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3] + 2,
  },
  segmentosCompactos: { alignSelf: "stretch" },
  segmentoCompacto: { flex: 1, alignItems: "center", paddingHorizontal: spacing[1] },
  separado: { borderLeftWidth: 1 },
  encolhe: { flexShrink: 1 },
  centro: { textAlign: "center" },
});
