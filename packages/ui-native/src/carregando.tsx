import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, StyleSheet, View, type DimensionValue } from "react-native";
import { pillRadius, radius, spacing } from "@taskbot/design-tokens";
import { comAlfa, sombra } from "./estilos";
import { usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

const usarDriverNativo = Platform.OS !== "web";

/**
 * Arco que gira sobre o trilho (1 volta a cada 0,9 s); parado no baixo estímulo e com movimento
 * reduzido. `cor` é a do arco (o texto do botão, por exemplo); sem ela, marca sobre o trilho.
 */
export function Giro({ cor, tamanho = 24 }: { cor?: string; tamanho?: number }) {
  const cores = useTokens();
  const { animar } = usePreferencias();
  const volta = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animar) return;
    const giro = Animated.loop(Animated.timing(volta, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: usarDriverNativo }));
    giro.start();
    return () => {
      giro.stop();
      volta.setValue(0);
    };
  }, [animar, volta]);

  const arco = cor ?? cores.marca;
  const trilho = cor ? comAlfa(cor, 0.3) : cores.trilho;
  const rotate = volta.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: pillRadius,
        borderWidth: 3,
        borderColor: trilho,
        borderTopColor: arco,
        borderRightColor: arco,
        transform: [{ rotate }],
      }}
    />
  );
}

/** "Carregando…" com o indicador, numa pílula. O leitor de tela anuncia ao aparecer. */
export function Indicador() {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  return (
    <View
      accessible
      accessibilityLabel="Carregando…"
      accessibilityLiveRegion="polite"
      style={[styles.indicador, { backgroundColor: cores.superficie, borderColor: cores.borda }]}
    >
      <Giro />
      <Texto papel={{ family: "body", size: 16, weight: 600, lineHeight: 1.5 }} cor="textoSuave">
        Carregando…
      </Texto>
    </View>
  );
}

export type VarianteEsqueleto = "lista" | "cartao";

const LARGURAS: DimensionValue[] = ["49%", "57%", "65%"];

/** Bloco do esqueleto na cor do trilho, com o brilho lento (parado no baixo estímulo). */
function Bloco({ brilho, largura, altura, raio }: { brilho: Animated.Value; largura?: DimensionValue; altura: number; raio: number }) {
  const cores = useTokens();
  const opacity = brilho.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.55, 1] });
  return <Animated.View style={{ width: largura, height: altura, borderRadius: raio, backgroundColor: cores.trilho, opacity }} />;
}

/**
 * Esqueleto com a forma do conteúdo. Passou de 1 s, aparece o `Indicador`, que é o que o leitor
 * de tela anuncia (os blocos ficam escondidos dele).
 */
export function Esqueleto({ variante = "lista", linhas = 3 }: { variante?: VarianteEsqueleto; linhas?: number }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo, animar } = usePreferencias();
  const brilho = useRef(new Animated.Value(0)).current;
  const [atrasado, setAtrasado] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAtrasado(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!animar) return;
    const pulso = Animated.loop(Animated.timing(brilho, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: usarDriverNativo }));
    pulso.start();
    return () => {
      pulso.stop();
      brilho.setValue(0);
    };
  }, [animar, brilho]);

  return (
    <View style={styles.esqueleto}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.largo}>
        {variante === "cartao" ? (
          <View
            style={[
              styles.cartao,
              { backgroundColor: cores.superficie, borderRadius: radius[modo].taskCard, boxShadow: sombra("cartaoTarefa", cores) },
            ]}
          >
            <Bloco brilho={brilho} largura={120} altura={26} raio={pillRadius} />
            <View style={styles.cartaoTopo}>
              <Bloco brilho={brilho} largura={96} altura={96} raio={spacing[6]} />
              <View style={styles.textos}>
                <Bloco brilho={brilho} largura="100%" altura={spacing[6]} raio={spacing[2]} />
                <Bloco brilho={brilho} largura="70%" altura={spacing[4]} raio={spacing[2]} />
              </View>
            </View>
            <Bloco brilho={brilho} altura={10} raio={pillRadius} />
            <Bloco brilho={brilho} altura={56} raio={spacing[5]} />
          </View>
        ) : (
          <View
            style={[
              styles.lista,
              { backgroundColor: cores.superficie, borderColor: cores.borda, borderRadius: radius[modo].card, boxShadow: sombra("vidro", cores) },
            ]}
          >
            {Array.from({ length: linhas }, (_, i) => (
              <View key={i} style={styles.item}>
                <Bloco brilho={brilho} largura={36} altura={36} raio={10} />
                <View style={styles.textos}>
                  <Bloco brilho={brilho} largura={LARGURAS[i % LARGURAS.length]} altura={spacing[3]} raio={6} />
                  <Bloco brilho={brilho} largura={120} altura={10} raio={6} />
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
      {atrasado && <Indicador />}
    </View>
  );
}

const estilos = StyleSheet.create({
  indicador: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing[2] + 2,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderWidth: 1,
    borderRadius: pillRadius,
  },
  esqueleto: { gap: spacing[3], alignItems: "flex-start" },
  largo: { alignSelf: "stretch" },
  lista: { padding: spacing[6], borderWidth: 1 },
  item: { flexDirection: "row", alignItems: "center", gap: spacing[3], paddingVertical: spacing[3] },
  textos: { flex: 1, gap: spacing[2] },
  cartao: { padding: spacing[6] + spacing[1], gap: spacing[3] + 2 },
  cartaoTopo: { flexDirection: "row", gap: spacing[4] },
});
