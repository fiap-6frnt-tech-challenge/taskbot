import { useContext } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { pillRadius, radius, spacing } from "@taskbot/design-tokens";
import { textoDePecas, type CartaoDeEstatisticaProps } from "@taskbot/ui/rotina";
import { SomDoToque } from "./botao";
import { comAlfa, fundoPressionado, sombra, useAnelDeFoco } from "./estilos";
import { Icone } from "./icone";
import { usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

/** Mesmo nome e props do `CartaoDeEstatistica` de @taskbot/ui. Pais: rótulo em cima; criança: vidro, número em cima. */
export function CartaoDeEstatistica({ valor, rotulo, tom, style }: CartaoDeEstatisticaProps & { style?: StyleProp<ViewStyle> }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const pais = modo === "pais";
  const numero = (
    <Texto papel={pais ? "display" : "titulo1"} cor={tom ?? "texto"} style={styles.numeros}>
      {valor}
    </Texto>
  );
  const legenda = (
    <Texto papel={pais ? "corpo" : "legenda"} cor="textoSuave">
      {rotulo}
    </Texto>
  );
  return (
    <View
      accessible
      accessibilityLabel={`${valor} ${rotulo}`}
      style={[
        styles.estatistica,
        pais
          ? { gap: 6, paddingVertical: 18, paddingRight: spacing[4], paddingLeft: 20, borderColor: cores.borda, borderRadius: radius.pais.card, backgroundColor: cores.superficie }
          : {
              paddingVertical: 9,
              paddingRight: spacing[4],
              paddingLeft: 15,
              borderColor: comAlfa(cores.superficie, 0.9),
              borderRadius: radius[modo].item,
              backgroundColor: comAlfa(cores.superficie, 0.74),
              boxShadow: sombra("vidro", cores),
            },
        style,
      ]}
    >
      {pais ? legenda : numero}
      {pais ? numero : legenda}
    </View>
  );
}

/** Mesmo nome e props do `ContadorDePecas` de @taskbot/ui. Peças nunca são tiradas como castigo. */
export function ContadorDePecas({ quantidade }: { quantidade: number }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const atelie = modo === "atelie";
  const texto = textoDePecas(quantidade);
  const [numero, palavra] = texto.split(" ");
  return (
    <View accessible accessibilityLabel={texto} style={[styles.contador, { backgroundColor: cores.pecaSuave }]}>
      <Icone nome="peca" tamanho={32} />
      <Texto papel={{ family: "title", size: 20, weight: atelie ? 800 : 700, lineHeight: atelie ? 1.15 : 1.2 }} cor="peca" style={styles.numeros}>
        {numero}
      </Texto>
      <Texto papel="legenda" cor="textoSuave">
        {palavra}
      </Texto>
    </View>
  );
}

/**
 * Mesmo nome e props do `BotaoDeAjuda` de @taskbot/ui. Fica no canto inferior direito da tela que o
 * contém (posição absoluta) e sempre visível; quem usa abre as opções. Pedir ajuda nunca tira peças.
 */
export function BotaoDeAjuda({ onPedirAjuda }: { onPedirAjuda: () => void }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const foco = useAnelDeFoco(cores);
  const somDoToque = useContext(SomDoToque);
  const atelie = modo === "atelie";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        somDoToque?.();
        onPedirAjuda();
      }}
      onFocus={foco.onFocus}
      onBlur={foco.onBlur}
      style={({ pressed }) => [
        styles.ajuda,
        {
          borderRadius: atelie ? pillRadius : 12,
          backgroundColor: pressed ? fundoPressionado(cores.ajuda, cores) : cores.ajuda,
          boxShadow: sombra("botaoAjuda", cores),
        },
        foco.estilo,
      ]}
    >
      <Icone nome="ajuda" tamanho={38} />
      <Texto papel={atelie ? "botaoGrande" : "corpoForte"} cor="sobreMarca">
        Pedir ajuda
      </Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  estatistica: { alignSelf: "flex-start", minWidth: 140, borderWidth: 1 },
  numeros: { fontVariant: ["tabular-nums"] },
  contador: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 7, paddingVertical: 5, paddingRight: spacing[4], paddingLeft: 6, borderRadius: pillRadius },
  ajuda: {
    position: "absolute",
    right: spacing[4],
    bottom: spacing[4],
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    minHeight: 56,
    paddingVertical: 9,
    paddingRight: 21,
    paddingLeft: 9,
  },
});
