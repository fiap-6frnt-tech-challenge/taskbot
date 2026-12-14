import type { TextStyle } from "react-native";
import { accessibleFonts, fontFamilies, type ReadingFont, type TypeStyle, type UiMode } from "@taskbot/design-tokens";

/**
 * Um nome por peso, os mesmos dos pacotes `@expo-google-fonts/*`. No Android, `fontWeight` não
 * escolhe o arquivo de uma família carregada pelo expo-font (Spike C): o app registra cada peso
 * com este nome, e o texto escolhe o nome pelo peso do token.
 * Só os pesos que os tokens e os componentes usam.
 */
export const PESOS_DAS_FONTES = {
  "Baloo 2": { 800: "Baloo2_800ExtraBold" },
  Nunito: { 400: "Nunito_400Regular", 600: "Nunito_600SemiBold", 700: "Nunito_700Bold", 800: "Nunito_800ExtraBold" },
  "Space Grotesk": { 500: "SpaceGrotesk_500Medium", 700: "SpaceGrotesk_700Bold" },
  Outfit: { 400: "Outfit_400Regular", 600: "Outfit_600SemiBold", 700: "Outfit_700Bold" },
  Inter: { 400: "Inter_400Regular", 600: "Inter_600SemiBold", 700: "Inter_700Bold" },
  "Atkinson Hyperlegible": { 400: "AtkinsonHyperlegible_400Regular", 700: "AtkinsonHyperlegible_700Bold" },
  OpenDyslexic: { 400: "OpenDyslexic_400Regular", 700: "OpenDyslexic_700Bold" },
} as const satisfies Record<string, Partial<Record<number, string>>>;

/** Altura natural da linha em em (ascent + descent do arquivo), a mesma em todos os pesos da família. */
const ALTURA_NATURAL: Record<keyof typeof PESOS_DAS_FONTES, number> = {
  "Baloo 2": 1.602,
  Nunito: 1.364,
  "Space Grotesk": 1.276,
  Outfit: 1.26,
  Inter: 1.21,
  "Atkinson Hyperlegible": 1.24,
  OpenDyslexic: 1.82,
};

/**
 * No iOS, quando a entrelinha é menor que a altura natural da fonte, o React Native encosta o texto
 * no topo e corta o que passa (`RCTApplyBaselineOffset`). O respiro em cima devolve a parte cortada
 * e as margens negativas centralizam a letra sem mudar o espaço que o texto ocupa.
 * `escala` é a fonte do sistema: multiplica o texto, mas não as margens.
 */
export function centralizarNaLinha({ fontFamily, fontSize, lineHeight }: Pick<TextStyle, "fontFamily" | "fontSize" | "lineHeight">, escala = 1) {
  const familia = (Object.keys(PESOS_DAS_FONTES) as (keyof typeof PESOS_DAS_FONTES)[]).find((f) =>
    (Object.values(PESOS_DAS_FONTES[f]) as string[]).includes(fontFamily ?? ""),
  );
  if (!familia || !fontSize || !lineHeight) return undefined;
  const sobra = (fontSize * ALTURA_NATURAL[familia] - lineHeight) * escala;
  if (sobra <= 0) return undefined;
  return { paddingTop: sobra, marginTop: -sobra / 2, marginBottom: -sobra / 2 };
}

type Pesos = typeof PESOS_DAS_FONTES;

/** Todos os nomes que o app precisa registrar com o expo-font. */
export type NomeDeFonte = { [F in keyof Pesos]: Pesos[F][keyof Pesos[F]] }[keyof Pesos];

/** Família da área (título ou corpo) ou a fonte de leitura escolhida, que vale para os dois. */
export function familiaDoPapel(modo: UiMode, estilo: Pick<TypeStyle, "family">, fonte: "padrao" | ReadingFont): string {
  if (fonte !== "padrao") return accessibleFonts[fonte];
  return fontFamilies[modo][estilo.family];
}

/** Nome registrado com o peso mais próximo do pedido; `undefined` se a família não está na tabela. */
export function nomeDoPeso(familia: string, peso: number): string | undefined {
  const tabela: Partial<Record<number, string>> | undefined = (PESOS_DAS_FONTES as Record<string, Partial<Record<number, string>>>)[familia];
  if (!tabela) return undefined;
  const disponiveis = Object.keys(tabela).map(Number);
  const maisProximo = disponiveis.reduce((a, b) => (Math.abs(b - peso) < Math.abs(a - peso) ? b : a));
  return tabela[maisProximo];
}
