import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ChildRepository,
  FamilyRepository,
  Clock,
  GuardianNotifier,
  GuardianRepository,
  IdGenerator,
  RedemptionRepository,
  RewardRepository,
  SchoolEventRepository,
  TaskRepository, OccurrenceRepository, OccurrenceExceptionRepository, DayOrderRepository,
  LedgerRepository, AchievementRepository, ApprovalCommands, ExecutionCommands, RedemptionCommands,
  HistoryRepository, InviteCommands, ChildSessionCommands,
  TaskV2Deps, ExecutionDeps, RedemptionDeps, ApproveCompletionDeps, BalanceDeps, AchievementDeps, AlertDeps,
} from "@taskbot/domain";
import { DomainError, toIsoDate } from "@taskbot/domain";
import { createAlertRepository } from "./alerts";
import { mapSupabaseError } from "./errors";
import {
  childFromRow,
  childToRow,
  guardianFromRow,
  redemptionFromRow,
  rewardFromRow,
  schoolEventFromRow,
  taskV2FromRow, taskV2ToRow, occurrenceFromRow, exceptionFromRow, ledgerFromRow, achievementFromRow,
  activityFromRow, inviteFromRow,
} from "./mappers";

function check<T>(result: { data: T; error: { message: string; details?: string | null } | null }): T {
  if (result.error) throw mapSupabaseError(result.error);
  return result.data;
}

/** Para consultas de lista e .single(): erro vira exceção e null vira falha explícita. */
function required<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  const data = check(result);
  if (data === null || data === undefined) throw new DomainError("nao_encontrado", "Registro não encontrado");
  return data;
}

/** Monta todas as dependências dos casos de uso sobre um cliente Supabase autenticado. */
export function createSupabaseDeps(db: SupabaseClient) {
  const familyOfChild = async (childId: string): Promise<string> =>
    required(await db.from("children").select("family_id").eq("id", childId).single()).family_id;

  const families: FamilyRepository = {
    async findById(id) {
      const row = check(await db.from("families").select("*").eq("id", id).maybeSingle());
      return row ? { id: row.id, name: row.name, timezone: row.timezone } : null;
    },
    async remove(id) { check(await db.rpc("delete_family", { family: id })); },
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
      // O update é liberado coluna a coluna: id e family_id só entram no insert
      const { id, family_id, ...fields } = childToRow(child);
      const existing = check(await db.from("children").select("id").eq("id", id).maybeSingle());
      if (existing) check(await db.from("children").update(fields).eq("id", id));
      else check(await db.from("children").insert({ id, family_id, ...fields }));
    },
    async remove(id) { check(await db.rpc("delete_child", { child: id })); },
  };

  const guardians: GuardianRepository = {
    async findById(id) {
      const row = check(await db.from("guardians").select("*").eq("id", id).maybeSingle());
      return row ? guardianFromRow(row) : null;
    },
    async listByFamily(familyId) {
      return required(await db.from("guardians").select("*").eq("family_id", familyId).order("created_at")).map(guardianFromRow);
    },
    async savePreferences(id, preferences) {
      check(await db.from("guardians").update({ preferences }).eq("id", id));
    },
  };

  const tasksV2: TaskRepository = {
    async findById(id) {
      const row = check(await db.from("tasks").select("*").eq("id", id).maybeSingle());
      return row ? taskV2FromRow(row) : null;
    },
    async listByChild(id) { return required(await db.from("tasks").select("*").eq("child_id", id).order("created_at").order("id")).map(taskV2FromRow); },
    async listBySeries(id) { return required(await db.from("tasks").select("*").eq("series_id", id).order("created_at").order("id")).map(taskV2FromRow); },
    async insert(task) { check(await db.from("tasks").insert(taskV2ToRow(task))); },
    async replaceVersion(expectedVersion, previous, next) {
      if (previous.archivedAt) return taskV2FromRow(required(await db.rpc("archive_task", { task: previous.id, expected_version: expectedVersion })));
      const row = taskV2ToRow(next ?? previous);
      const fields = ["title", "icon", "skill", "steps", "recurrence", "period", "time", "duration_minutes", "confirmation", "pieces", "free_order", "child_id", "choices"];
      const changes = Object.fromEntries(fields.map(field => [field, row[field]]));
      return taskV2FromRow(required(await db.rpc("update_task", { task: previous.id, expected_version: expectedVersion, changes, apply_to: "daqui_para_frente" })));
    },
  };

  const occurrences: OccurrenceRepository = {
    async findById(id) {
      const row = check(await db.from("task_completions").select("*").eq("id", id).maybeSingle());
      return row ? occurrenceFromRow(row) : null;
    },
    async findByTaskAndDate(taskId, date) {
      const row = check(await db.from("task_completions").select("*").eq("task_id", taskId).eq("date", date).maybeSingle());
      return row ? occurrenceFromRow(row) : null;
    },
    async listByChild(childId) { return required(await db.from("task_completions").select("*").eq("child_id", childId)).map(occurrenceFromRow); },
    async listAwaitingByFamily(familyId) {
      return required(await db.from("task_completions").select("*").eq("family_id", familyId).eq("status", "aguardando")).map(occurrenceFromRow);
    },
    async save() { throw new DomainError("acao_nao_permitida", "Use os comandos de execução atômicos"); },
  };

  const exceptions: OccurrenceExceptionRepository = {
    async findByTaskAndDate(taskId, date) {
      const row = check(await db.from("occurrence_exceptions").select("*").eq("task_id", taskId).eq("date", date).maybeSingle());
      return row ? exceptionFromRow(row) : null;
    },
    async listByTaskIds(ids) {
      if (!ids.length) return [];
      return required(await db.from("occurrence_exceptions").select("*").in("task_id", ids)).map(exceptionFromRow);
    },
    async saveIfAbsent(exception, _seriesTaskIds, expectedVersion) {
      if (exception.kind === "alterada") {
        if (expectedVersion === undefined || !exception.changes) throw new DomainError("dados_invalidos", "Versão e alterações são obrigatórias");
        const changes = Object.fromEntries(Object.entries(exception.changes).map(([key, value]) => [key === "durationMinutes" ? "duration_minutes" : key, value ?? null]));
        return required(await db.rpc("save_today_exception_if_absent", { task: exception.taskId, day: exception.date, expected_version: expectedVersion, changes }));
      }
      return required(await db.rpc("save_exception_if_absent", { task: exception.taskId, day: exception.date, new_day: exception.postponedTo ?? null }));
    },
    async remove(taskId, date) { check(await db.rpc("restore_occurrence", { task: taskId, day: date })); },
  };

  const dayOrders: DayOrderRepository = {
    async find(childId, date, period) {
      const row = check(await db.from("day_orders").select("task_ids").eq("child_id", childId).eq("date", date).eq("period", period).maybeSingle());
      return row?.task_ids ?? null;
    },
    async save(_childId, date, period, taskIds) { check(await db.rpc("reorder_day", { day: date, day_part: period, task_order: taskIds })); },
  };

  const ledger: LedgerRepository = {
    async listByChild(childId) { return required(await db.from("piece_ledger").select("*").eq("child_id", childId).order("id")).map(ledgerFromRow); },
    async append() { throw new DomainError("acao_nao_permitida", "O extrato é gravado por operações atômicas"); },
  };
  const achievements: AchievementRepository = {
    async listByChild(childId) { return required(await db.from("achievements").select("*").eq("child_id", childId).order("earned_at")).map(achievementFromRow); },
    async addMany() { throw new DomainError("acao_nao_permitida", "Conquistas são concedidas por operações atômicas"); },
    async markSeen(_childId, keys) { check(await db.rpc("mark_achievement_seen", { keys })); },
  };

  const approvals: ApprovalCommands = {
    async approve({ occurrenceId, autonomy }) { return occurrenceFromRow(required(await db.rpc("approve_completion", { occurrence: occurrenceId, level: autonomy }))); },
    async approveInBatch({ occurrenceIds, autonomy }) {
      const row = required(await db.rpc("approve_in_batch", { occurrences: occurrenceIds, level: autonomy }));
      return { approved: row.aprovadas.map(occurrenceFromRow), alreadyDecided: row.ja_decididas.map(({ id, ...details }: { id: string; [key: string]: unknown }) => ({ occurrenceId: id, details })) };
    },
    async undo({ occurrenceId }) { return occurrenceFromRow(required(await db.rpc("undo_approval", { occurrence: occurrenceId }))); },
    async correctAutonomy({ occurrenceId, autonomy }) { return occurrenceFromRow(required(await db.rpc("correct_autonomy", { occurrence: occurrenceId, level: autonomy }))); },
    async completeAutomatic({ occurrence }) { return occurrenceFromRow(required(await db.rpc("submit_task", { task: occurrence.taskId, day: occurrence.date }))); },
  };

  const execution: ExecutionCommands = {
    async start(task, day) { return occurrenceFromRow(required(await db.rpc("start_task", { task, day }))); },
    async advance(occurrence, expected_step) { return occurrenceFromRow(required(await db.rpc("advance_step", { occurrence, expected_step }))); },
    async pause(occurrence, elapsed) { return occurrenceFromRow(required(await db.rpc("pause_task", { occurrence, elapsed }))); },
    async resume(occurrence) { return occurrenceFromRow(required(await db.rpc("resume_task", { occurrence }))); },
    async choose(task, day, option) { return occurrenceFromRow(required(await db.rpc("choose_option", { task, day, option }))); },
    async submit(task, day) { return occurrenceFromRow(required(await db.rpc("submit_task", { task, day }))); },
    async requestHelp(task, day, step, elapsed) {
      const row = check(await db.rpc("request_help_with_elapsed", { task: task ?? null, day: day ?? null, step: step ?? null, elapsed: elapsed ?? null }));
      return row ? occurrenceFromRow(row) : null;
    },
    async review(occurrence) { return occurrenceFromRow(required(await db.rpc("review_completion", { occurrence }))); },
    async reorder(day, day_part, task_order) { return required(await db.rpc("reorder_day", { day, day_part, task_order })).task_ids; },
  };

  const redemptionCommands: RedemptionCommands = {
    async request({ rewardId }) { return redemptionFromRow(required(await db.rpc("request_redemption", { reward: rewardId }))); },
    async cancel({ redemptionId }) { return redemptionFromRow(required(await db.rpc("cancel_redemption", { redemption: redemptionId }))); },
    async decide({ redemptionId, approve, scheduledFor }) { return redemptionFromRow(required(await db.rpc("decide_redemption", { redemption: redemptionId, approve, scheduled: scheduledFor ?? null }))); },
    async complete({ redemptionId }) { return redemptionFromRow(required(await db.rpc("complete_redemption", { redemption: redemptionId }))); },
    async reschedule({ redemptionId, scheduledFor }) { return redemptionFromRow(required(await db.rpc("reschedule_redemption", { redemption: redemptionId, scheduled: scheduledFor ?? null }))); },
  };

  const history: HistoryRepository = {
    async list(familyId, { limit, byGuardians, childId, actor, entities, since, before } = {}) {
      let query = db.from("activity_log").select("*").eq("family_id", familyId).order("id", { ascending: false });
      if (byGuardians) query = query.not("actor_guardian_id", "is", null);
      if (childId) query = query.eq("child_id", childId);
      if (actor) query = "guardianId" in actor ? query.eq("actor_guardian_id", actor.guardianId) : query.eq("actor_child_id", actor.childId);
      if (entities) query = query.in("entity", entities);
      if (since) query = query.gte("created_at", since.toISOString());
      if (before !== undefined) query = query.lt("id", before);
      if (limit !== undefined) query = query.limit(limit);
      return required(await query).map(activityFromRow);
    },
  };
  const invites: InviteCommands = {
    async list(familyId) { return required(await db.from("guardian_invites").select("*").eq("family_id", familyId).order("created_at", { ascending: false })).map(inviteFromRow); },
    async create(_guardianId, email) { return inviteFromRow(required(await db.rpc("create_invite", { invite_email: email }))); },
    async revoke(_guardianId, inviteId) { return inviteFromRow(required(await db.rpc("revoke_invite", { invite: inviteId }))); },
    async accept({ code, name }) { return required(await db.rpc("accept_invite", { invite_code: code, guardian_name: name })); },
  };
  const childSession: ChildSessionCommands = {
    async setPin(_guardianId, childId, pin) { check(await db.rpc("set_child_pin", { child: childId, pin })); },
    async signIn(childId, pin) {
      const result = required(await db.rpc("sign_in_child", { child: childId, pin }));
      if (result.ok) return { ok: true, childId: result.child_id, expiresAt: new Date(result.expira_em) };
      if (result.motivo === "bloqueado") throw new DomainError("pin_bloqueado", "PIN bloqueado", { bloqueadoAte: result.bloqueado_ate });
      return { ok: false, remainingAttempts: result.tentativas_restantes };
    },
    async currentChildId() { return check(await db.rpc("current_child_id")); },
    async signOut() { check(await db.rpc("sign_out_child")); },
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
      check(await db.from("rewards").upsert({ id: r.id, family_id: r.familyId, title: r.title, icon: r.icon, cost: r.cost, family_seal: r.familySeal, archived_at: r.archivedAt?.toISOString() ?? null }));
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
    async findById(id) {
      const row = check(await db.from("school_events").select("*").eq("id", id).maybeSingle());
      return row ? schoolEventFromRow(row) : null;
    },
    async listByFamilyFrom(familyId, from) {
      return required(await db.from("school_events").select("*").eq("family_id", familyId).gte("date", from).order("date")).map(schoolEventFromRow);
    },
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
    async remove(id) { check(await db.from("school_events").delete().eq("id", id)); },
  };

  /** As RPCs persistem os alertas na mesma transação; não publicar em canal público. */
  const notifier: GuardianNotifier = {
    async helpRequested() {},
    async awaitingConfirmation() {},
    async redemptionRequested() {},
  };

  const clock: Clock = { now: () => new Date(), today: (timezone) => toIsoDate(new Date(), timezone) };
  const ids: IdGenerator = { next: () => crypto.randomUUID() };

  const deps = { families, children, guardians, tasksV2, occurrences, exceptions, dayOrders, ledger, achievements, approvals, execution, redemptionCommands, history, invites, childSession, rewards, redemptions, schoolEvents, alerts: createAlertRepository(db), notifier, clock, ids };
  return deps satisfies TaskV2Deps & ExecutionDeps & RedemptionDeps & ApproveCompletionDeps & BalanceDeps & AchievementDeps & AlertDeps;
}
