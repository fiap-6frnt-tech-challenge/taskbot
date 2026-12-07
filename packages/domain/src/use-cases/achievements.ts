import type { Achievement, AchievementKey, ChildId } from "../entities";
import type { AchievementRepository, Clock } from "../ports";

export interface AchievementDeps {
  achievements: AchievementRepository;
  clock: Clock;
}

/** Todas as conquistas da criança, na ordem em que foram ganhas (a patente Nº 001 é a primeira). */
export async function listAchievements(deps: AchievementDeps, input: { childId: ChildId }): Promise<Achievement[]> {
  const list = await deps.achievements.listByChild(input.childId);
  return [...list].sort((a, b) => a.earnedAt.getTime() - b.earnedAt.getTime());
}

/** Grava que a criança viu a celebração. Várias conquistas juntas viram uma celebração só. */
export async function markAchievementSeen(deps: AchievementDeps, input: { childId: ChildId; keys: AchievementKey[] }): Promise<void> {
  await deps.achievements.markSeen(input.childId, input.keys, deps.clock.now());
}
