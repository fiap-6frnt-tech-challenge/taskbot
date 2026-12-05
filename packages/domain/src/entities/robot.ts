import type { Skill } from "./skill";

/** Nível da peça do robô. Ateliê: Rascunho, Montado, Funcionando, Turbo · Laboratório: Protótipo, Beta, Estável, Avançado */
export type PieceLevel = 1 | 2 | 3 | 4;

export const XP_PER_LEVEL = 100;

/** Nível pelos pontos, nunca abaixo do maior já alcançado (que vem das conquistas de nível). */
export function pieceLevel(xp: number, reached: PieceLevel = 1): PieceLevel {
  const byXp = Math.min(4, Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1) as PieceLevel;
  return byXp > reached ? byXp : reached;
}

/** Estágio geral do mascote: média dos níveis das 4 peças, arredondada para baixo. */
export function mascotStage(levels: Record<Skill, PieceLevel>): PieceLevel {
  const values = Object.values(levels);
  return Math.floor(values.reduce((sum, level) => sum + level, 0) / values.length) as PieceLevel;
}

/**
 * Progresso dentro do nível ("85/100 XP"); null no Nv 4.
 * Depois de um Desfazer, o nível pode estar acima dos pontos: a barra fica em 0 até passar do piso.
 */
export function levelProgress(xp: number, level: PieceLevel): { current: number; goal: number } | null {
  if (level === 4) return null;
  const floor = (level - 1) * XP_PER_LEVEL;
  return { current: Math.min(XP_PER_LEVEL, Math.max(0, xp - floor)), goal: XP_PER_LEVEL };
}
