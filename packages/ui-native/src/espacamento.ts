import { readingSpacing } from "@taskbot/design-tokens";
import { useMemo } from "react";
import { usePreferencias } from "./preferencias";

const ESPACOS = new Set([
  "padding", "paddingTop", "paddingBottom", "paddingLeft", "paddingRight", "paddingHorizontal", "paddingVertical",
  "margin", "marginTop", "marginBottom", "marginLeft", "marginRight", "marginHorizontal", "marginVertical",
  "gap", "rowGap", "columnGap",
]);

/** Leitura facilitada (×1,12) e dislexia (×1,22): os espaços crescem com a fonte, como `--espaco-*` na web. */
export function useFatorDeEspaco(): number {
  return readingSpacing[usePreferencias().fonte];
}

function espacar<T extends object>(estilos: T, fator: number): T {
  return Object.fromEntries(Object.entries(estilos).map(([nome, estilo]) => [
    nome,
    Object.fromEntries(Object.entries(estilo as object).map(([chave, valor]) => [chave, ESPACOS.has(chave) && typeof valor === "number" ? valor * fator : valor])),
  ])) as T;
}

/** As folhas de `StyleSheet.create` com padding, margin e gap no fator da fonte de leitura. */
export function useEstilos<T extends object>(estilos: T): T {
  const fator = useFatorDeEspaco();
  return useMemo(() => (fator === 1 ? estilos : espacar(estilos, fator)), [estilos, fator]);
}
