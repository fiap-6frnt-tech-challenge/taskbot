import type { ColorScheme, SemanticColors } from "./colors";
import { colors } from "./colors";
import type { UiMode } from "./typography";

/** Valor fixo ou cor semântica (acompanha tema e contraste). */
export type ShadowColor = string | { token: keyof SemanticColors };

export interface ShadowLayer {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: ShadowColor;
}

export type ShadowName = "cartao" | "cartaoTarefa" | "itemLinhaDoTempo" | "degrauBotao" | "vidro" | "botaoAjuda" | "brilhoCheck";

export const shadows: Record<ShadowName, { layers: ShadowLayer[]; backdropBlur?: number }> = {
  cartao: {
    layers: [
      { x: 0, y: 2, blur: 0, spread: 0, color: { token: "borda" } },
      { x: 0, y: 16, blur: 36, spread: -26, color: "#27234366" },
    ],
  },
  cartaoTarefa: {
    layers: [
      { x: 0, y: 2, blur: 0, spread: 0, color: { token: "borda" } },
      { x: 0, y: 18, blur: 40, spread: -22, color: "#27234359" },
    ],
  },
  itemLinhaDoTempo: { layers: [{ x: 0, y: 2, blur: 0, spread: 0, color: { token: "borda" } }] },
  degrauBotao: { layers: [{ x: 0, y: 5, blur: 0, spread: 0, color: { token: "marcaProfunda" } }] },
  vidro: { layers: [{ x: 0, y: 20, blur: 50, spread: -34, color: "#27234380" }], backdropBlur: 14 },
  botaoAjuda: { layers: [{ x: 0, y: 8, blur: 24, spread: 0, color: "#00000033" }] },
  brilhoCheck: {
    layers: [
      { x: 0, y: 0, blur: 6, spread: 0, color: "#4FD8E0" },
      { x: 0, y: 0, blur: 14, spread: 0, color: "#4FD8E0B2" },
    ],
  },
};

/** Formato `box-shadow` (CSS e React Native). */
export function shadowToCss(name: ShadowName, resolve: (token: keyof SemanticColors) => string): string {
  return shadows[name].layers
    .map((l) => `${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${typeof l.color === "string" ? l.color : resolve(l.color.token)}`)
    .join(", ");
}

export function shadowFor(name: ShadowName, scheme: ColorScheme): string {
  return shadowToCss(name, (token) => colors[scheme][token]);
}

/** Alto contraste e baixo estímulo removem o pontilhado e a aurora. */
export const backgrounds: Record<UiMode, "liso" | "aurora" | "protoboard"> = {
  atelie: "liso",
  laboratorio: "aurora",
  pais: "protoboard",
};

export const protoboard = { gap: 18, dot: 2.6 } as const;
