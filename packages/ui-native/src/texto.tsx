import { Text, type TextProps } from "react-native";
import { fontScaleSteps, readingSpacing, readingTypeScale, typeScale, type TypeRole, type TypeStyle } from "@taskbot/design-tokens";
import { estiloDaFonte, familiaDoPapel } from "./fontes";
import { usePreferencias, useTokens } from "./preferencias";

export interface TextoProps extends TextProps {
  papel?: TypeRole;
  /** Cor do token; o padrão é `texto`. */
  cor?: "texto" | "textoSuave" | "marca" | "sobreMarca";
}

const reserva: TypeStyle = { family: "body", size: 16, weight: 400, lineHeight: 1.5 };

/** Estilo do token para o papel, resolvido para a área, a fonte de leitura e o nível escolhidos. */
export function useEstiloDeTexto(papel: TypeRole) {
  const { modo, fonte, nivelFonte } = usePreferencias();
  const estilo =
    (fonte !== "padrao" ? readingTypeScale[fonte][papel] : undefined) ?? typeScale[modo][papel] ?? typeScale.atelie[papel] ?? reserva;
  const escala = fontScaleSteps[nivelFonte];
  const fontSize = estilo.size * escala;
  const entrelinha = estilo.lineHeight * (fonte === "padrao" ? 1 : readingSpacing[fonte] / readingSpacing.padrao);
  return {
    ...estiloDaFonte(familiaDoPapel(modo, estilo, fonte), estilo.weight),
    fontSize,
    // RN aplica o fontScale do sistema ao fontSize e ao lineHeight quando allowFontScaling é true
    lineHeight: Math.round(fontSize * Math.min(entrelinha, 1.9)),
    letterSpacing: estilo.letterSpacing ? estilo.letterSpacing * fontSize : undefined,
  };
}

/**
 * Texto do Design System. O tamanho é token × nível (A–A+++); a escala do sistema
 * (Configurações → Tamanho da fonte) multiplica por cima, porque `allowFontScaling` fica ligado
 * e sem `maxFontSizeMultiplier`.
 */
export function Texto({ papel = "corpo", cor = "texto", style, ...props }: TextoProps) {
  const cores = useTokens();
  const estilo = useEstiloDeTexto(papel);
  return <Text {...props} allowFontScaling style={[{ color: cores[cor] }, estilo, style]} />;
}
