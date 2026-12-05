import type { TextStyle } from "react-native";

export { familiaDoPapel } from "./fontes.shared";

/** Na web a família tem todos os pesos (@font-face do @fontsource): nome da família + peso. */
export function estiloDaFonte(familia: string, peso: number): Pick<TextStyle, "fontFamily" | "fontWeight"> {
  return { fontFamily: `"${familia}"`, fontWeight: String(peso) as TextStyle["fontWeight"] };
}
