import type { UiMode } from "./typography";

export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 } as const;

/** Raio por área: mais arredondado no Ateliê. */
export const radius: Record<UiMode, { card: number; button: number }> = {
  atelie: { card: 24, button: 20 },
  laboratorio: { card: 16, button: 12 },
  pais: { card: 12, button: 8 },
};

/** Alvo de toque mínimo (áreas clicáveis ampliadas para crianças menores). */
export const touchTarget: Record<UiMode, number> = {
  atelie: 56,
  laboratorio: 48,
  pais: 44,
};

/** Movimento: nada passa de 200 ms; tudo desliga em baixo estímulo. */
export const motion = {
  transitionMs: 200,
  stampMs: 180,
  easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
} as const;
