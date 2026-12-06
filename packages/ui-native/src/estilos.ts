import { useState } from "react";
import { Platform, type NativeSyntheticEvent, type TargetedEvent, type ViewStyle } from "react-native";
import { focusRing, shadowToCss, type SemanticColors, type ShadowName } from "@taskbot/design-tokens";
import { comAlfa, misturar } from "./cores";

export { comAlfa, misturar } from "./cores";

/** Sombra dos tokens no formato `boxShadow` (React Native 0.76+ e react-native-web). */
export function sombra(nome: ShadowName, cores: SemanticColors): string {
  return shadowToCss(nome, (token) => cores[token]);
}

/** Fundo pressionado: 12% do texto sobre o fundo; sobre transparente, o texto a 12%. */
export function fundoPressionado(fundo: string, cores: SemanticColors): string {
  return fundo === "transparent" ? comAlfa(cores.texto, 0.12) : misturar(fundo, cores.texto, 0.12);
}

/**
 * Anel de foco (teclado, controle remoto ou leitor de tela com teclado). Na web, só com
 * `:focus-visible`, para não aparecer no clique do mouse. `afastamento` negativo põe o anel por dentro.
 */
export function useAnelDeFoco(cores: SemanticColors, afastamento: number = focusRing.offset) {
  const [focado, setFocado] = useState(false);
  const estilo: ViewStyle | undefined = focado
    ? { outlineColor: cores.foco, outlineStyle: "solid", outlineWidth: focusRing.width, outlineOffset: afastamento }
    : undefined;
  return {
    estilo,
    onFocus: (evento: NativeSyntheticEvent<TargetedEvent>) => {
      if (Platform.OS === "web") {
        const alvo = evento.target as unknown as { matches?: (seletor: string) => boolean };
        setFocado(alvo.matches?.(":focus-visible") ?? true);
        return;
      }
      setFocado(true);
    },
    onBlur: () => setFocado(false),
  };
}
