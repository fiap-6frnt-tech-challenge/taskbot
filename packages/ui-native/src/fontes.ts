import type { TextStyle } from "react-native";
import { nomeDoPeso } from "./fontes.shared";

export { centralizarNaLinha, familiaDoPapel, nomeDoPeso, PESOS_DAS_FONTES, type NomeDeFonte } from "./fontes.shared";

/**
 * Android e iOS: o nome registrado do peso, sem `fontWeight`, porque o arquivo já tem o peso.
 * Sem a família na tabela, a fonte do sistema com o peso. Na web vale `fontes.web.ts`.
 */
export function estiloDaFonte(familia: string, peso: number): Pick<TextStyle, "fontFamily" | "fontWeight"> {
  const nome = nomeDoPeso(familia, peso);
  if (!nome) return { fontWeight: String(peso) as TextStyle["fontWeight"] };
  return { fontFamily: nome };
}
