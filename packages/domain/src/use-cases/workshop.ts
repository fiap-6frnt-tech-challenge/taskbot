import { mascotStage, SKILLS, type Achievement, type Balance, type ChildId, type LedgerEntry, type PieceLevel, type RarePiece, type Reward, type Skill } from "../entities";
import { DomainError } from "../errors";
import type { AchievementRepository, ChildRepository, Clock, FamilyRepository, LedgerRepository, RedemptionRepository, RewardRepository } from "../ports";
import { balanceOf } from "./balance";
import { getRobotPanel, type BoardDeps, type RobotPanel } from "./today-board";

export type EarnedAchievement = Achievement &
  (
    | { kind: "nivel"; skill: Skill; level: 2 | 3 | 4; /** Ordem em que a criança ganhou: "Patente Nº 001" é a primeira. */ number: number }
    | { kind: "rara"; piece: RarePiece }
    | { kind: "selo"; /** Ausente no "Família em equipe" e quando a criança não lê mais a experiência. */ reward?: Reward }
  );

export interface Workshop {
  robot: RobotPanel;
  /** Fuso da família, para a data da patente. */
  timezone: string;
  stage: PieceLevel;
  balance: Balance;
  /** Na ordem em que foram ganhas. Nada sai daqui: nem Desfazer, nem troca de interface. */
  achievements: EarnedAchievement[];
  /** Experiências ativas que viram selo de família e ainda não viraram: os selos que faltam. */
  pendingSeals: Reward[];
}

export interface Celebration {
  /** Ainda não vistas: várias juntas viram uma celebração só. */
  achievements: EarnedAchievement[];
  /** Bônus de constância dos últimos 7 dias que continuam valendo. */
  bonuses: LedgerEntry[];
}

export type WorkshopDeps = BoardDeps & {
  achievements: AchievementRepository;
  ledger: LedgerRepository;
  redemptions: RedemptionRepository;
  rewards: RewardRepository;
};

export interface CelebrationDeps {
  children: ChildRepository;
  families: FamilyRepository;
  achievements: AchievementRepository;
  ledger: LedgerRepository;
  rewards: RewardRepository;
  clock: Clock;
}

const SKILL_ORDER = new Map(SKILLS.map((skill, i) => [skill, i]));
const BONUS_WINDOW_MS = 7 * 86_400_000;

function describe(achievements: Achievement[], rewards: Reward[]): EarnedAchievement[] {
  const byId = new Map(rewards.map((r) => [r.id, r]));
  const sorted = achievements
    .map((a) => ({ a, parts: a.key.split(":") }))
    .sort((x, y) => x.a.earnedAt.getTime() - y.a.earnedAt.getTime()
      || (SKILL_ORDER.get(x.parts[1] as Skill) ?? 9) - (SKILL_ORDER.get(y.parts[1] as Skill) ?? 9)
      || x.a.key.localeCompare(y.a.key));
  let patents = 0;
  return sorted.map(({ a, parts: [kind, id = "", level] }): EarnedAchievement => {
    if (kind === "nivel") return { ...a, kind, skill: id as Skill, level: Number(level) as 2 | 3 | 4, number: ++patents };
    if (kind === "rara") return { ...a, kind, piece: id as RarePiece };
    const reward = byId.get(id);
    return { ...a, kind: "selo", ...(reward ? { reward } : {}) };
  });
}

/** Oficina (Ateliê) e Habilidades (Laboratório): os mesmos dados, mostrados como patentes ou páginas do manual. */
export async function getWorkshop(deps: WorkshopDeps, input: { childId: ChildId }): Promise<Workshop> {
  const child = await deps.children.findById(input.childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  const [family, robot, achievements, rewards, entries, redemptions] = await Promise.all([
    deps.families.findById(child.familyId),
    getRobotPanel(deps, { familyId: child.familyId, childId: child.id }),
    deps.achievements.listByChild(child.id),
    deps.rewards.listByFamily(child.familyId),
    deps.ledger.listByChild(child.id),
    deps.redemptions.listByChild(child.id),
  ]);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const earned = new Set(achievements.map((a) => a.key));
  return {
    robot,
    timezone: family.timezone,
    stage: mascotStage(Object.fromEntries(robot.pieces.map((p) => [p.skill, p.level])) as Record<Skill, PieceLevel>),
    balance: balanceOf(entries, redemptions),
    achievements: describe(achievements, rewards),
    pendingSeals: rewards.filter((r) => r.familySeal && !r.archivedAt && !earned.has(`selo:${r.id}`)),
  };
}

/** O que o Meu dia celebra ao abrir: conquistas ainda não vistas e o bônus de constância que chegou. */
export async function getCelebration(deps: CelebrationDeps, input: { childId: ChildId }): Promise<Celebration> {
  const child = await deps.children.findById(input.childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  const [achievements, rewards, entries] = await Promise.all([
    deps.achievements.listByChild(child.id),
    deps.rewards.listByFamily(child.familyId),
    deps.ledger.listByChild(child.id),
  ]);
  const since = deps.clock.now().getTime() - BONUS_WINDOW_MS;
  const ofWeek = (refId: string, kind: LedgerEntry["kind"]) => entries.filter((e) => e.refId === refId && e.kind === kind).length;
  // O Desfazer que derruba a semana para 4 dias estorna o bônus com a mesma referência
  const bonuses = entries.filter((e) => e.kind === "bonus"
    && e.createdAt.getTime() >= since
    && !entries.some((x) => x.kind === "bonus" && x.refId === e.refId && x.seq > e.seq)
    && ofWeek(e.refId, "bonus") > ofWeek(e.refId, "estorno"));
  return { achievements: describe(achievements, rewards).filter((a) => !a.seenAt), bonuses };
}
