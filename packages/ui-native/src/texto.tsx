import type { ComponentRef, Ref } from "react";
import { Text, type TextProps, type TextStyle } from "react-native";
import { fontScaleSteps, readingSpacing, readingTypeScale, typeScale, type SemanticColors, type TypeRole, type TypeStyle } from "@taskbot/design-tokens";
import { estiloDaFonte, familiaDoPapel } from "./fontes";
import { usePreferencias, useTokens } from "./preferencias";

const reserva: TypeStyle = { family: "body", size: 16, weight: 400, lineHeight: 1.5 };

/** Teto da entrelinha (com o espaçamento das fontes de leitura, nenhum texto fica solto demais). */
const ENTRELINHA_MAXIMA = 1.9;

/**
 * Estilo de texto resolvido para a área, a fonte de leitura e o nível escolhidos.
 * Recebe um papel dos tokens ou um estilo próprio (o botão e o selo têm medidas fora dos papéis).
 */
export function useEstiloDeTexto(tipografia: TypeRole | TypeStyle): TextStyle {
  const { modo, fonte, nivelFonte } = usePreferencias();
  let estilo: TypeStyle;
  let daLeitura = false;
  if (typeof tipografia === "string") {
    const deLeitura = fonte !== "padrao" ? readingTypeScale[fonte][tipografia] : undefined;
    daLeitura = deLeitura !== undefined;
    estilo = deLeitura ?? typeScale[modo][tipografia] ?? typeScale.atelie[tipografia] ?? reserva;
  } else {
    estilo = tipografia;
  }
  const fontSize = estilo.size * fontScaleSteps[nivelFonte];
  // Os estilos de leitura já trazem a entrelinha maior; os outros ganham o espaçamento da fonte
  const entrelinha = daLeitura ? estilo.lineHeight : estilo.lineHeight * readingSpacing[fonte];
  return {
    ...estiloDaFonte(familiaDoPapel(modo, estilo, fonte), estilo.weight),
    fontSize,
    // O React Native aplica a escala do sistema ao fontSize e ao lineHeight (allowFontScaling)
    lineHeight: Math.round(fontSize * Math.min(entrelinha, ENTRELINHA_MAXIMA)),
    ...(estilo.letterSpacing ? { letterSpacing: estilo.letterSpacing * fontSize } : {}),
  };
}

export interface TextoProps extends TextProps {
  /** Papel dos tokens (`corpo`, `titulo1`...) ou um estilo próprio. Padrão: `corpo`. */
  papel?: TypeRole | TypeStyle;
  /** Cor dos tokens. Padrão: `texto`. */
  cor?: keyof SemanticColors;
  ref?: Ref<ComponentRef<typeof Text>>;
}

/**
 * Texto do Design System. O tamanho é token × nível (A–A+++), e a escala do sistema
 * (Configurações → Tamanho da fonte) multiplica por cima: `allowFontScaling` fica ligado e sem
 * `maxFontSizeMultiplier`. Nunca dê altura fixa a um texto: ele quebra linha e a tela rola.
 */
export function Texto({ papel = "corpo", cor = "texto", style, ...props }: TextoProps) {
  const cores = useTokens();
  const estilo = useEstiloDeTexto(papel);
  return <Text {...props} allowFontScaling style={[{ color: cores[cor] }, estilo, style]} />;
}
