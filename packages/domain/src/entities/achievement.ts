import type { ChildId, RewardId } from "./ids";
import type { DoneTaskFacts } from "./progress";
import { pieceLevel, type PieceLevel } from "./robot";
import { SKILLS, type Skill } from "./skill";

export type RarePiece = "adesivo_estrela" | "antena_dourada" | "oculos_aurora";

export type AchievementKey =
  | `nivel:${Skill}:${2 | 3 | 4}`
  | `rara:${RarePiece}`
  | `selo:${RewardId}`
  | "selo:familia_em_equipe"; // P1

/** Marco que nunca se perde. A chave é única por criança. */
export interface Achievement {
  childId: ChildId;
  key: AchievementKey;
  earnedAt: Date;
  /** A celebração aparece uma vez, enquanto está vazio. */
  seenAt?: Date;
}

/** Dias diferentes com tarefa feita por conta própria para a Antena dourada. */
export const GOLDEN_ANTENNA_DAYS = 7;

/** Maior nível já alcançado na habilidade, pelas conquistas de nível. */
export function reachedLevel(skill: Skill, earned: readonly AchievementKey[]): PieceLevel {
  for (const level of [4, 3, 2] as const) if (earned.includes(`nivel:${skill}:${level}`)) return level;
  return 1;
}

/**
 * Conquistas novas depois de Feito, de uma correção de autonomia ou de uma troca realizada.
 * Nunca tira nada: devolve só as chaves que ainda não foram ganhas.
 * `done` são todas as tarefas feitas da criança, e `xp`, os pontos atuais por habilidade.
 */
export function evaluateAchievements(input: {
  xp: Record<Skill, number>;
  done: DoneTaskFacts[];
  earned: readonly AchievementKey[];
}): AchievementKey[] {
  const earned = new Set(input.earned);
  const found: AchievementKey[] = [];
  const add = (key: AchievementKey) => {
    if (!earned.has(key) && !found.includes(key)) found.push(key);
  };

  for (const skill of SKILLS) {
    const level = pieceLevel(input.xp[skill], reachedLevel(skill, input.earned));
    for (const n of [2, 3, 4] as const) if (level >= n) add(`nivel:${skill}:${n}`);
  }
  // Óculos aurora: a primeira peça no Nv 4
  if ([...earned, ...found].some((key) => key.startsWith("nivel:") && key.endsWith(":4"))) add("rara:oculos_aurora");
  // Adesivo estrela: a primeira tarefa feita depois de pedir ajuda
  if (input.done.some((d) => d.helpRequested)) add("rara:adesivo_estrela");
  // Antena dourada: 7 dias, seguidos ou não, com pelo menos uma tarefa feita por conta própria
  const ownDays = new Set(input.done.filter((d) => d.autonomy === "sozinho").map((d) => d.date));
  if (ownDays.size >= GOLDEN_ANTENNA_DAYS) add("rara:antena_dourada");

  return found;
}
