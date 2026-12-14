import type { TextStyle } from "react-native";

export { centralizarNaLinha, familiaDoPapel, nomeDoPeso, PESOS_DAS_FONTES, type NomeDeFonte } from "./fontes.shared";

/**
 * Web (Storybook com react-native-web): a família tem todos os pesos pelo `@font-face` do
 * `@fontsource`, então vale o nome da família com o peso. A dislexia cai na Atkinson, como na web.
 */
export function estiloDaFonte(familia: string, peso: number): Pick<TextStyle, "fontFamily" | "fontWeight"> {
  const reserva = familia === "OpenDyslexic" ? ', "Atkinson Hyperlegible"' : "";
  return { fontFamily: `"${familia}"${reserva}, system-ui, sans-serif`, fontWeight: String(peso) as TextStyle["fontWeight"] };
}
