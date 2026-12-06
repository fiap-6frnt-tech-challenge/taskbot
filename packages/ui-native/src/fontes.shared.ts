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
