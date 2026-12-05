import type { TextStyle } from "react-native";
export { familiaDoPapel } from "./fontes.shared";

/**
 * SPIKE C — no Android, `fontWeight` não escolhe o arquivo de uma família carregada em tempo de
 * execução (expo-font): cada peso precisa de um nome próprio. O app registra os arquivos com
 * estes nomes (os mesmos dos pacotes @expo-google-fonts) e o texto escolhe o nome pelo peso do
 * token, sem passar `fontWeight`. Na web (Storybook, Expo web) vale `fontes.web.ts`.
 */
const pesos: Record<string, Partial<Record<number, string>>> = {
  "Baloo 2": { 400: "Baloo2_400Regular", 500: "Baloo2_500Medium", 600: "Baloo2_600SemiBold", 700: "Baloo2_700Bold", 800: "Baloo2_800ExtraBold" },
  Nunito: { 400: "Nunito_400Regular", 600: "Nunito_600SemiBold", 700: "Nunito_700Bold", 800: "Nunito_800ExtraBold" },
  OpenDyslexic: { 400: "OpenDyslexic_400Regular", 700: "OpenDyslexic_700Bold" },
};

/** Nome registrado mais próximo do peso pedido; sem a família carregada, a fonte do sistema. */
export function estiloDaFonte(familia: string, peso: number): Pick<TextStyle, "fontFamily" | "fontWeight"> {
  const tabela = pesos[familia];
  if (!tabela) return { fontWeight: String(peso) as TextStyle["fontWeight"] };
  const disponiveis = Object.keys(tabela).map(Number);
  const maisProximo = disponiveis.reduce((a, b) => (Math.abs(b - peso) < Math.abs(a - peso) ? b : a));
  return { fontFamily: tabela[maisProximo] };
}

