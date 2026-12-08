import { ledgerKey } from "../entities";
import { DomainError } from "../errors";
import {
  planApproval,
  planAutomatic,
  planCorrection,
  planUndo,
  occurrenceConflict,
  type ApprovalEffects,
  type ChildRecords,
} from "../use-cases/approve-completion";
import type {
  Achievement,
  Child,
  Family,
  Guardian,
  LedgerEntry,
  Redemption,
  Reward,
  SchoolEvent,
  LegacyTask,
  LegacyTaskCompletion,
  Task,
  TaskOccurrence,
  OccurrenceException,
  Alert,
  AlertSettings,
} from "../entities";
import type {
  AchievementRepository,
  ApprovalCommands,
  BatchApproval,
  ChildRepository,
  FamilyRepository,
  Clock,
  LegacyCompletionRepository,
  GuardianNotifier,
  GuardianRepository,
  IdGenerator,
  LedgerRepository,
  RedemptionRepository,
  RewardRepository,
  SchoolEventRepository,
  LegacyTaskRepository,
  TaskRepository,
  OccurrenceRepository,
  OccurrenceExceptionRepository,
  DayOrderRepository,
  AlertRepository,
} from "../ports";
import { toIsoDate } from "../use-cases/dates";

/**
 * Adaptadores em memória: usados nos testes e no modo demonstração
 * (web e mobile rodam sem Supabase configurado).
 */
class MemoryStore<T extends { id: string }> {
  readonly items = new Map<string, T>();
  constructor(seed: T[] = []) {
    for (const item of seed) this.items.set(item.id, item);
  }
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async save(item: T) {
    this.items.set(item.id, item);
  }
  all() {
    return [...this.items.values()];
  }
}

export interface InMemorySeed {
  families?: Family[];
  children?: Child[];
  guardians?: Guardian[];
  tasks?: Task[];
  completions?: LegacyTaskCompletion[];
  tasksV2?: Task[];
  occurrences?: TaskOccurrence[];
  exceptions?: OccurrenceException[];
  rewards?: Reward[];
  redemptions?: Redemption[];
  ledger?: LedgerEntry[];
  achievements?: Achievement[];
  schoolEvents?: SchoolEvent[];
  alerts?: Alert[];
  alertSettings?: Record<string, AlertSettings>;
  now?: Date;
}

export function createInMemoryDeps(seed: InMemorySeed = {}) {
  const families = new MemoryStore(seed.families);
  const children = new MemoryStore(seed.children);
  const guardians = new MemoryStore(seed.guardians);
  const tasksV2 = new MemoryStore([...(seed.tasks ?? []), ...(seed.tasksV2 ?? [])]);
  const occurrences = new MemoryStore(seed.occurrences);
  const exceptions = new Map((seed.exceptions ?? []).map((e) => [`${e.taskId}:${e.date}`, e]));
  const rewards = new MemoryStore(seed.rewards);
  const redemptions = new MemoryStore(seed.redemptions);
  const schoolEvents = new MemoryStore(seed.schoolEvents);
  const alertStore = new MemoryStore(seed.alerts);
  const settingsStore = new Map(Object.entries(seed.alertSettings ?? {}));
  const dayOrderStore = new Map<string, string[]>();
  // Chave única do efeito, como no banco: repetir não repete o lançamento nem a conquista
  const ledger = new Map((seed.ledger ?? []).map((e) => [ledgerKey(e), e]));
  const achievements = new Map((seed.achievements ?? []).map((a) => [`${a.childId}:${a.key}`, a]));
  const notifications: Array<{ type: string; payload: unknown }> = [];
  let counter = 0;
  let now = seed.now ?? new Date();

  for (const completion of seed.completions ?? []) {
    const task = tasksV2.items.get(completion.taskId);
    if (!task) throw new Error("Tarefa da ocorrência não encontrada");
    occurrences.items.set(completion.id, {
      ...completion, stepIndex: 0, elapsedSeconds: 0, xp: 0, approvalSeq: 0,
      title: task.title, skill: task.skill, pieces: task.pieces,
    });
  }

  const childRepo: ChildRepository = {
    findById: (id) => children.findById(id),
    listByFamily: async (familyId) => children.all().filter((c) => c.familyId === familyId),
    save: (c) => children.save(c),
  };
  const familyRepo: FamilyRepository = { findById: (id) => families.findById(id) };
  const guardianRepo: GuardianRepository = { findById: (id) => guardians.findById(id) };
  const taskRepo: LegacyTaskRepository = {
    findById: (id) => tasksV2.findById(id),
    listByChild: async (childId) => tasksV2.all().filter((t) => t.childId === childId),
    save: async (t) => {
      const existing = tasksV2.items.get(t.id);
      const family = families.items.get(t.familyId);
      if (!existing && !family && !("startsOn" in t)) throw new Error("Família da tarefa não encontrada");
      const task = {
        ...existing, ...t,
        seriesId: existing?.seriesId ?? ("seriesId" in t ? String(t.seriesId) : t.id),
        startsOn: existing?.startsOn ?? ("startsOn" in t ? String(t.startsOn) : toIsoDate(now, family!.timezone)),
        version: existing?.version ?? ("version" in t ? Number(t.version) : 1),
      } as Task;
      await tasksV2.save(task);
    },
  };
  const completionRepo: LegacyCompletionRepository = {
    findById: (id) => occurrences.findById(id),
    findByTaskAndDate: async (taskId, date) => occurrences.all().find((c) => c.taskId === taskId && c.date === date) ?? null,
    listByChildBetween: async (childId, from, to) =>
      occurrences.all().filter((c) => c.childId === childId && c.date >= from && c.date <= to),
    listAwaitingByFamily: async (familyId) => {
      const ids = new Set(children.all().filter((c) => c.familyId === familyId).map((c) => c.id));
      return occurrences.all().filter((c) => c.status === "aguardando" && ids.has(c.childId));
    },
    save: async (c) => {
      const task = tasksV2.items.get(c.taskId);
      if (!task) throw new Error("Tarefa da ocorrência não encontrada");
      const existing = occurrences.items.get(c.id);
      await occurrences.save({
        stepIndex: 0, elapsedSeconds: 0, xp: 0, approvalSeq: 0, title: task.title, skill: task.skill, pieces: task.pieces,
        ...existing, ...c,
      });
    },
  };
  const taskV2Repo: TaskRepository = {
    findById: (id) => tasksV2.findById(id),
    listByChild: async (childId) => tasksV2.all().filter((t) => t.childId === childId),
    listBySeries: async (seriesId) => tasksV2.all().filter((t) => t.seriesId === seriesId),
    insert: async (task) => {
      if (tasksV2.items.has(task.id)) throw new Error("Tarefa já existe");
      await tasksV2.save(task);
    },
    replaceVersion: async (expectedVersion, previous, next) => {
      const current = tasksV2.items.get(previous.id);
      if (!current || current.version !== expectedVersion) return false;
      if (next && tasksV2.items.has(next.id)) throw new Error("Tarefa já existe");
      tasksV2.items.set(previous.id, previous);
      if (next) tasksV2.items.set(next.id, next);
      return true;
    },
  };
  const occurrenceRepo: OccurrenceRepository = {
    findById: (id) => occurrences.findById(id),
    save: (occurrence) => occurrences.save(occurrence),
    findByTaskAndDate: async (taskId, date) => occurrences.all().find((o) => o.taskId === taskId && o.date === date) ?? null,
    listByChild: async (childId) => occurrences.all().filter((o) => o.childId === childId),
  };
  const exceptionRepo: OccurrenceExceptionRepository = {
    findByTaskAndDate: async (taskId, date) => exceptions.get(`${taskId}:${date}`) ?? null,
    listByTaskIds: async (taskIds) => [...exceptions.values()].filter((e) => taskIds.includes(e.taskId)),
    saveIfAbsent: async (exception, seriesTaskIds) => {
      const key = `${exception.taskId}:${exception.date}`;
      if (exceptions.has(key)) return false;
      if (exception.kind === "adiada" && [...exceptions.values()].some((e) =>
        seriesTaskIds.includes(e.taskId) && e.kind === "adiada" && e.postponedTo === exception.postponedTo,
      )) return false;
      exceptions.set(key, exception);
      return true;
    },
    remove: async (taskId, date) => { exceptions.delete(`${taskId}:${date}`); },
  };
  const dayOrders: DayOrderRepository = {
    find: async (childId, date, period) => dayOrderStore.get(`${childId}:${date}:${period}`) ?? null,
    save: async (childId, date, period, taskIds) => { dayOrderStore.set(`${childId}:${date}:${period}`, [...taskIds]); },
  };
  const rewardRepo: RewardRepository = {
    findById: (id) => rewards.findById(id),
    listByFamily: async (familyId) => rewards.all().filter((r) => r.familyId === familyId),
    save: (r) => rewards.save(r),
  };
  const redemptionRepo: RedemptionRepository = {
    findById: (id) => redemptions.findById(id),
    listByChild: async (childId) => redemptions.all().filter((r) => r.childId === childId),
    findAwaiting: async (childId, rewardId) =>
      redemptions.all().find((r) => r.childId === childId && r.rewardId === rewardId && r.status === "aguardando") ?? null,
    save: (r) => redemptions.save(r),
  };
  const ledgerRepo: LedgerRepository = {
    listByChild: async (childId) => [...ledger.values()].filter((e) => e.childId === childId),
    append: async (entry) => {
      if (ledger.has(ledgerKey(entry))) return false;
      ledger.set(ledgerKey(entry), entry);
      return true;
    },
  };
  const achievementRepo: AchievementRepository = {
    listByChild: async (childId) => [...achievements.values()].filter((a) => a.childId === childId),
    addMany: async (items) => {
      const added = items.filter((a) => !achievements.has(`${a.childId}:${a.key}`));
      for (const a of added) achievements.set(`${a.childId}:${a.key}`, a);
      return added;
    },
    markSeen: async (childId, keys, at) => {
      for (const key of keys) {
        const a = achievements.get(`${childId}:${key}`);
        if (a && !a.seenAt) achievements.set(`${childId}:${key}`, { ...a, seenAt: at });
      }
    },
  };
  // Aprovação atômica: cada comando lê e grava sem await no meio, como uma transação (ADR-004, regra 12)
  const records = (childId: string): ChildRecords => ({
    occurrences: occurrences.all().filter((o) => o.childId === childId),
    exceptions: [...exceptions.values()],
    ledger: [...ledger.values()].filter((e) => e.childId === childId),
    achievements: [...achievements.values()].filter((a) => a.childId === childId).map((a) => a.key),
    reserved: redemptions.all().filter((r) => r.childId === childId && r.status === "aguardando").reduce((sum, r) => sum + r.cost, 0),
  });
  const commit = ({ occurrence, ledger: entries, achievements: keys }: ApprovalEffects) => {
    occurrences.items.set(occurrence.id, occurrence);
    for (const entry of entries) if (!ledger.has(ledgerKey(entry))) ledger.set(ledgerKey(entry), { ...entry, id: ids.next() });
    for (const key of keys) {
      const id = `${occurrence.childId}:${key}`;
      if (!achievements.has(id)) achievements.set(id, { childId: occurrence.childId, key, earnedAt: now });
    }
    return occurrence;
  };
  const guardianOccurrence = (guardianId: string, occurrenceId: string) => {
    const occurrence = occurrences.items.get(occurrenceId);
    const child = occurrence && children.items.get(occurrence.childId);
    const guardian = guardians.items.get(guardianId);
    if (!occurrence || !child || !guardian) throw new DomainError("nao_encontrado", "Ocorrência não encontrada");
    if (guardian.familyId !== child.familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");
    return occurrence;
  };
  const approvals: ApprovalCommands = {
    approve: async ({ guardianId, occurrenceId, autonomy }) => {
      const occurrence = guardianOccurrence(guardianId, occurrenceId);
      const effects = planApproval(records(occurrence.childId), occurrence, guardianId, autonomy, now);
      return effects ? commit(effects) : occurrence;
    },
    approveInBatch: async ({ guardianId, occurrenceIds, autonomy }) => {
      // Confere todos antes: um item de outra família desfaz o lote inteiro
      const unique = [...new Set(occurrenceIds)];
      unique.forEach((id) => guardianOccurrence(guardianId, id));
      const result: BatchApproval = { approved: [], alreadyDecided: [] };
      for (const id of unique) {
        const occurrence = occurrences.items.get(id)!;
        try {
          const effects = planApproval(records(occurrence.childId), occurrence, guardianId, occurrence.helpRequested ? "com_ajuda" : autonomy, now);
          result.approved.push(effects ? commit(effects) : occurrence);
        } catch (error) {
          if (!(error instanceof DomainError) || error.code !== "status_invalido") throw error;
          result.alreadyDecided.push({ occurrenceId: id, details: error.details ?? {} });
        }
      }
      return result;
    },
    undo: async ({ guardianId, occurrenceId }) => {
      const occurrence = guardianOccurrence(guardianId, occurrenceId);
      const effects = planUndo(records(occurrence.childId), occurrence, guardianId, now);
      return effects ? commit(effects) : occurrence;
    },
    correctAutonomy: async ({ guardianId, occurrenceId, autonomy }) => {
      const occurrence = guardianOccurrence(guardianId, occurrenceId);
      const effects = planCorrection(records(occurrence.childId), occurrence, autonomy);
      return effects ? commit(effects) : occurrence;
    },
    completeAutomatic: async ({ occurrence }) => {
      const stored = occurrences.items.get(occurrence.id);
      if (stored?.status === "feita") return stored;
      if (stored && stored.status !== "a_fazer" && stored.status !== "em_andamento") throw occurrenceConflict(stored);
      return commit(planAutomatic(records(occurrence.childId), occurrence, now));
    },
  };
  const schoolEventRepo: SchoolEventRepository = {
    listByChildBetween: async (childId, from, to) =>
      schoolEvents.all().filter((e) => e.childId === childId && e.date >= from && e.date <= to),
    save: (e) => schoolEvents.save(e),
  };
  const alertRepo: AlertRepository = {
    list: async (familyId) => alertStore.all().filter(a => a.familyId === familyId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    markRead: async (familyId, id, at) => {
      const alert = alertStore.items.get(id);
      if (alert?.familyId === familyId && !alert.readAt) {
        await alertStore.save({ ...alert, readAt: at });
      }
    },
    getSettings: async (familyId) => families.items.has(familyId) ? settingsStore.get(familyId) ?? {} : null,
    saveSettings: async (familyId, settings) => {
      if (!families.items.has(familyId)) throw new Error("Família não encontrada");
      settingsStore.set(familyId, settings);
    },
    summary: async (familyId, date, timezone) => {
      const ids = new Set(children.all().filter(c => c.familyId === familyId).map(c => c.id));
      const day = occurrences.all().filter(o => ids.has(o.childId));
      const tomorrow = new Date(`${date}T00:00:00Z`);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      return {
        date,
        completed: day.filter(o => o.status === "feita" && o.approvedAt && toIsoDate(o.approvedAt, timezone) === date).length,
        awaiting: day.filter(o => o.status === "aguardando").length,
        help: alertStore.all().filter(a => a.familyId === familyId && a.kind === "ajuda" && toIsoDate(a.createdAt, timezone) === date).length,
        redemptions: redemptions.all().filter(r => ids.has(r.childId) && r.status === "aguardando").length,
        tomorrowEvents: schoolEvents.all().filter(e => e.familyId === familyId && e.date === tomorrow.toISOString().slice(0, 10)),
      };
    },
  };
  const notifier: GuardianNotifier = {
    helpRequested: async (payload) => {
      const refId = payload.occurrenceId ?? payload.childId;
      if (alertStore.all().some(a => a.kind === "ajuda" && a.refId === refId && !a.readAt)) return;
      notifications.push({ type: "ajuda", payload });
      await alertStore.save({ id: `alerta-${++counter}`, familyId: payload.familyId, childId: payload.childId, kind: "ajuda", refId, data: { ...payload }, createdAt: now });
    },
    awaitingConfirmation: async (payload) => {
      notifications.push({ type: "fila", payload });
      if (!alertStore.all().some(a => a.kind === "aguardando" && a.refId === payload.completionId && !a.readAt)) {
        await alertStore.save({ id: `alerta-${++counter}`, familyId: payload.familyId, kind: "aguardando", refId: payload.completionId, data: {}, createdAt: now });
      }
    },
    redemptionRequested: async (payload) => {
      notifications.push({ type: "troca", payload });
      await alertStore.save({ id: `alerta-${++counter}`, familyId: payload.familyId, childId: payload.childId, kind: "troca", refId: payload.redemptionId, data: {}, createdAt: now });
    },
  };
  const clock: Clock = { now: () => now, today: (timezone) => toIsoDate(now, timezone) };
  const ids: IdGenerator = { next: () => `id-${++counter}` };

  return {
    children: childRepo,
    families: familyRepo,
    guardians: guardianRepo,
    tasks: taskRepo,
    completions: completionRepo,
    tasksV2: taskV2Repo,
    occurrences: occurrenceRepo,
    dayOrders,
    exceptions: exceptionRepo,
    rewards: rewardRepo,
    redemptions: redemptionRepo,
    ledger: ledgerRepo,
    achievements: achievementRepo,
    schoolEvents: schoolEventRepo,
    alerts: alertRepo,
    notifier,
    approvals,
    clock,
    ids,
    /** Inspeção nos testes */
    notifications,
    markHelpAlertRead: (occurrenceId: string) => {
      for (const alert of alertStore.all()) {
        if (alert.kind === "ajuda" && alert.refId === occurrenceId && !alert.readAt) {
          alertStore.items.set(alert.id, { ...alert, readAt: now });
        }
      }
    },
    setNow: (date: Date) => {
      now = date;
    },
  };
}
