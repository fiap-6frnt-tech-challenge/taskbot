import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ChildRepository,
  FamilyRepository,
  Clock,
  LegacyCompletionRepository,
  GuardianNotifier,
  GuardianRepository,
  IdGenerator,
  RedemptionRepository,
  RewardRepository,
  SchoolEventRepository,
  LegacyTaskRepository,
} from "@taskbot/domain";
import { toIsoDate } from "@taskbot/domain";
import { createAlertRepository } from "./alerts";
import {
  childFromRow,
  childToRow,
  completionFromRow,
  completionToRow,
  redemptionFromRow,
  rewardFromRow,
  schoolEventFromRow,
  taskFromRow,
  taskToRow,
} from "./mappers";

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/** Para consultas de lista e .single(): erro vira exceção e null vira falha explícita. */
function required<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  const data = check(result);
  if (data === null || data === undefined) throw new Error("Registro não encontrado");
  return data;
}

/** Monta todas as dependências dos casos de uso sobre um cliente Supabase autenticado. */
export function createSupabaseDeps(db: SupabaseClient) {
  const familyOfChild = async (childId: string): Promise<string> =>
    required(await db.from("children").select("family_id").eq("id", childId).single()).family_id;

  const families: FamilyRepository = {
    async findById(id) {
      const row = check(await db.from("families").select("*").eq("id", id).maybeSingle());
      // O schema v1 não tem timezone; S1-01 usa o mesmo padrão para os dados existentes.
      return row ? { id: row.id, name: row.name, timezone: row.timezone ?? "America/Sao_Paulo" } : null;
    },
  };

  const children: ChildRepository = {
    async findById(id) {
      const row = check(await db.from("children").select("*").eq("id", id).maybeSingle());
      return row ? childFromRow(row) : null;
    },
    async listByFamily(familyId) {
      return required(await db.from("children").select("*").eq("family_id", familyId).order("birth_date")).map(childFromRow);
    },
    async save(child) {
      check(await db.from("children").upsert(childToRow(child)));
    },
  };

  const guardians: GuardianRepository = {
    async findById(id) {
      const r = check(await db.from("guardians").select("*").eq("id", id).maybeSingle());
      return r ? { id: r.id, familyId: r.family_id, name: r.name, email: r.email } : null;
    },
  };

  const tasks: LegacyTaskRepository = {
    async findById(id) {
      const row = check(await db.from("tasks").select("*").eq("id", id).maybeSingle());
      return row ? taskFromRow(row) : null;
    },
    async listByChild(childId) {
      return required(await db.from("tasks").select("*").eq("child_id", childId)).map(taskFromRow);
    },
    async save(task) {
      check(await db.from("tasks").upsert(taskToRow(task)));
    },
  };

  const completions: LegacyCompletionRepository = {
    async findById(id) {
      const row = check(await db.from("task_completions").select("*").eq("id", id).maybeSingle());
      return row ? completionFromRow(row) : null;
    },
    async findByTaskAndDate(taskId, date) {
      const row = check(await db.from("task_completions").select("*").eq("task_id", taskId).eq("date", date).maybeSingle());
      return row ? completionFromRow(row) : null;
    },
    async listByChildBetween(childId, from, to) {
      return required(
        await db.from("task_completions").select("*").eq("child_id", childId).gte("date", from).lte("date", to),
      ).map(completionFromRow);
    },
    async listAwaitingByFamily(familyId) {
      return required(
        await db.from("task_completions").select("*").eq("family_id", familyId).eq("status", "aguardando"),
      ).map(completionFromRow);
    },
    async save(completion) {
      check(await db.from("task_completions").upsert(completionToRow(completion, await familyOfChild(completion.childId))));
    },
  };

  const rewards: RewardRepository = {
    async findById(id) {
      const row = check(await db.from("rewards").select("*").eq("id", id).maybeSingle());
      return row ? rewardFromRow(row) : null;
    },
    async listByFamily(familyId) {
      return required(await db.from("rewards").select("*").eq("family_id", familyId)).map(rewardFromRow);
    },
    async save(r) {
      check(await db.from("rewards").upsert({ id: r.id, family_id: r.familyId, title: r.title, icon: r.icon, cost: r.cost, active: !r.archivedAt }));
    },
  };

  const redemptions: RedemptionRepository = {
    async findById(id) {
      const row = check(await db.from("redemptions").select("*").eq("id", id).maybeSingle());
      return row ? redemptionFromRow(row) : null;
    },
    async listByChild(childId) {
      return required(await db.from("redemptions").select("*").eq("child_id", childId)).map(redemptionFromRow);
    },
    async findAwaiting(childId, rewardId) {
      const row = check(
        await db.from("redemptions").select("*").eq("child_id", childId).eq("reward_id", rewardId).eq("status", "aguardando").maybeSingle(),
      );
      return row ? redemptionFromRow(row) : null;
    },
    async save(r) {
      check(
        await db.from("redemptions").upsert({
          id: r.id,
          family_id: await familyOfChild(r.childId),
          reward_id: r.rewardId,
          child_id: r.childId,
          cost: r.cost,
          status: r.status,
          requested_at: r.requestedAt.toISOString(),
          decided_by: r.decidedBy ?? null,
          decided_at: r.decidedAt?.toISOString() ?? null,
        }),
      );
    },
  };

  const schoolEvents: SchoolEventRepository = {
    async listByChildBetween(childId, from, to) {
      return required(
        await db.from("school_events").select("*").eq("child_id", childId).gte("date", from).lte("date", to).order("date"),
      ).map(schoolEventFromRow);
    },
    async save(e) {
      check(
        await db.from("school_events").upsert({
          id: e.id,
          family_id: e.familyId,
          child_id: e.childId,
          kind: e.kind,
          title: e.title,
          date: e.date,
          time: e.time ?? null,
        }),
      );
    },
  };

  /** As RPCs persistem os alertas na mesma transação; não publicar em canal público. */
  const notifier: GuardianNotifier = {
    async helpRequested() {},
    async awaitingConfirmation() {},
    async redemptionRequested() {},
  };

  const clock: Clock = { now: () => new Date(), today: (timezone) => toIsoDate(new Date(), timezone) };
  const ids: IdGenerator = { next: () => crypto.randomUUID() };

  return { families, children, guardians, tasks, completions, rewards, redemptions, schoolEvents, alerts: createAlertRepository(db), notifier, clock, ids };
}
