import type { UiMode } from "./typography";

/** Múltiplos de 4 px; na web vira rem. */
export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const;

export type SpacingStep = keyof typeof spacing;

export interface ModeRadius {
  card: number;
  taskCard: number;
  item: number;
  button: number;
  buttonLarge: number;
  badge: number;
}

export const pillRadius = 999;

export const radius: Record<UiMode, ModeRadius> = {
  atelie: { card: 26, taskCard: 32, item: 22, button: 16, buttonLarge: 22, badge: pillRadius },
  laboratorio: { card: 14, taskCard: 16, item: 12, button: 8, buttonLarge: 8, badge: 8 },
  pais: { card: 14, taskCard: 14, item: 14, button: 14, buttonLarge: 14, badge: pillRadius },
};

/** Vale para todas as áreas; o botão Mini (38 px) amplia a área de toque. */
export const minTouchTarget = 48;

export const buttonHeights = { mini: 38, padrao: 48, grande: 64 } as const;

/** Altura do botão principal: o Ateliê usa o botão grande. */
export const touchTarget: Record<UiMode, number> = {
  atelie: buttonHeights.grande,
  laboratorio: buttonHeights.padrao,
  pais: buttonHeights.padrao,
};

export const focusRing = { width: 3, offset: 3 } as const;
