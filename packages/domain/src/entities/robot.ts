import type { Skill } from "./skill";

/**
 * Estágios do robô montável:
 * 1 cabeça + hélice → 2 corpo + braços → 3 antena, óculos e núcleo brilhante.
 */
export type RobotStage = 1 | 2 | 3;

export const STAGE_THRESHOLDS: Record<RobotStage, number> = { 1: 0, 2: 30, 3: 90 };

export function robotStage(skillXp: Record<Skill, number>): RobotStage {
  const total = Object.values(skillXp).reduce((sum, xp) => sum + xp, 0);
  if (total >= STAGE_THRESHOLDS[3]) return 3;
  if (total >= STAGE_THRESHOLDS[2]) return 2;
  return 1;
}

/** Nível de uma habilidade (a cada 10 pontos sobe um nível). */
export function skillLevel(xp: number): number {
  return Math.floor(xp / 10) + 1;
}
