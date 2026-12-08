import type { ChildId, DaySituation, EditScope, GuardianId, OccurrenceException, Recurrence, TaskId, TaskOccurrence, Task } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, FamilyRepository, GuardianRepository, IdGenerator, OccurrenceExceptionRepository, OccurrenceRepository, TaskRepository } from "../ports";
import { addDays, occursOn } from "./dates";

export interface TaskV2Deps {
  children: ChildRepository;
  families: FamilyRepository;
  guardians: GuardianRepository;
  tasksV2: TaskRepository;
  occurrences: OccurrenceRepository;
  exceptions: OccurrenceExceptionRepository;
  clock: Clock;
  ids: IdGenerator;
}

export interface TaskActor { guardianId: GuardianId }
export type TaskFields = Omit<Task, "id" | "seriesId" | "startsOn" | "endsOn" | "version" | "archivedAt" | "updatedBy" | "updatedAt">;

function invalid(field: string): never { throw new DomainError("dados_invalidos", field); }
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  if (year < 100 || month < 1 || month > 12 || day < 1) return false;
  const days = [31, year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= days[month - 1]!;
}

function validate(task: TaskFields, today: string): void {
  if (typeof task.title !== "string" || !task.title.trim() || task.title.length > 60) invalid("title");
  if (typeof task.icon !== "string" || !task.icon.trim()) invalid("icon");
  if (!["estudos", "organizacao", "autocuidado", "casa"].includes(task.skill)) invalid("skill");
  if (!["manha", "tarde", "noite"].includes(task.period)) invalid("period");
  if (task.time !== undefined) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(task.time)) invalid("time");
    const hour = Number(task.time.slice(0, 2));
    if ((task.period === "manha" && hour >= 12) || (task.period === "tarde" && (hour < 12 || hour >= 18)) || (task.period === "noite" && hour < 18)) invalid("time");
  }
  if (task.durationMinutes !== undefined && (!Number.isInteger(task.durationMinutes) || task.durationMinutes < 1 || task.durationMinutes > 120)) invalid("durationMinutes");
  if (!Number.isInteger(task.pieces) || task.pieces < 1 || task.pieces > 10) invalid("pieces");
  if (!["automatica", "responsavel"].includes(task.confirmation)) invalid("confirmation");
  if (!Array.isArray(task.steps) || task.steps.length > 10 || task.steps.some((s) => typeof s?.title !== "string" || !s.title.trim() || s.title.length > 80)) invalid("steps");
  if (task.choices !== undefined && (!Array.isArray(task.choices) || task.choices.length !== 3 || task.steps.length > 0 || task.choices.some((c) => typeof c?.title !== "string" || !c.title.trim() || c.title.length > 40 || typeof c.icon !== "string" || !c.icon.trim()))) invalid("choices");
  const r = task.recurrence;
  if (!r || !["diaria", "semanal", "uma_vez"].includes(r.kind)) invalid("recurrence");
  if (r.kind === "uma_vez" && (!validDate(r.date) || r.date < today)) invalid("recurrence");
  if (r.kind === "semanal" && (!Array.isArray(r.weekdays) || !r.weekdays.length || r.weekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6))) invalid("recurrence");
}

function normalize(task: TaskFields): TaskFields {
  const recurrence = task.recurrence;
  return recurrence.kind === "semanal" && new Set(recurrence.weekdays).size === 7
    ? { ...task, recurrence: { kind: "diaria" } }
    : task;
}

async function authorize(deps: TaskV2Deps, guardianId: GuardianId, familyId: string): Promise<void> {
  const guardian = await deps.guardians.findById(guardianId);
  if (!guardian) throw new DomainError("nao_encontrado", "Responsável não encontrado");
  if (guardian.familyId !== familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");
}

async function familyToday(deps: TaskV2Deps, familyId: string): Promise<string> {
  const family = await deps.families.findById(familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  return deps.clock.today(family.timezone);
}

async function validateChild(deps: TaskV2Deps, task: TaskFields): Promise<void> {
  const child = await deps.children.findById(task.childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  if (child.familyId !== task.familyId) throw new DomainError("fora_da_familia", "Criança de outra família");
}

async function ownedTask(deps: TaskV2Deps, actor: TaskActor, taskId: TaskId): Promise<Task> {
  const task = await deps.tasksV2.findById(taskId);
  if (!task) throw new DomainError("nao_encontrado", "Tarefa não encontrada");
  await authorize(deps, actor.guardianId, task.familyId);
  return task;
}

/** Por que a de hoje fica como está: a criança já mexeu nela, ou ela foi adiada, cancelada ou alterada. */
async function keepsToday(deps: TaskV2Deps, task: Task, today: string): Promise<"comecou" | "excecao" | null> {
  const [occurrence, exceptions] = await Promise.all([
    deps.occurrences.findByTaskAndDate(task.id, today), deps.exceptions.listByTaskIds([task.id]),
  ]);
  if (occurrence) return "comecou";
  return exceptions.some((e) => e.date === today || (e.kind === "adiada" && e.postponedTo === today)) ? "excecao" : null;
}

async function cutDate(deps: TaskV2Deps, task: Task, today: string): Promise<string> {
  return (await keepsToday(deps, task, today)) ? addDays(today, 1) : today;
}

export async function createTask(deps: TaskV2Deps, input: TaskActor & { task: TaskFields }): Promise<Task> {
  await authorize(deps, input.guardianId, input.task.familyId);
  const today = await familyToday(deps, input.task.familyId);
  await validateChild(deps, input.task);
  validate(input.task, today);
  const id = deps.ids.next();
  const task: Task = { ...normalize(input.task), id, seriesId: id, startsOn: today, version: 1, updatedBy: input.guardianId, updatedAt: deps.clock.now() };
  await deps.tasksV2.insert(task);
  return task;
}

export async function listTasks(deps: TaskV2Deps, input: TaskActor & { childId: ChildId }): Promise<Task[]> {
  const child = await deps.children.findById(input.childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  await authorize(deps, input.guardianId, child.familyId);
  const today = await familyToday(deps, child.familyId);
  const candidates = (await deps.tasksV2.listByChild(child.id)).filter((t) => !t.archivedAt && (!t.endsOn || t.endsOn >= today));
  const latest = new Map<string, Task>();
  for (const task of candidates) {
    const current = latest.get(task.seriesId);
    if (!current || task.startsOn > current.startsOn) latest.set(task.seriesId, task);
  }
  return [...latest.values()];
}

export type TodayChanges = NonNullable<OccurrenceException["changes"]>;

/**
 * O que um "Só hoje" grava (seção 10): título, ícone, período, horário, minutos, etapas e peças.
 * `null` quando a mudança mexe em outro campo (criança, categoria, recorrência, confirmação, ordem, opções),
 * que só muda "Daqui para frente".
 */
export function onlyTodayChanges(task: Task, next: TaskFields): TodayChanges | null {
  const n = normalize(next);
  const recurrence = (r: Recurrence) => (r.kind === "semanal" ? `semanal:${[...r.weekdays].sort().join()}` : r.kind === "uma_vez" ? `uma_vez:${r.date}` : r.kind);
  const choices = (t: TaskFields) => JSON.stringify(t.choices?.map((c) => [c.title, c.icon, c.hint ?? ""]) ?? null);
  const steps = (t: TaskFields) => JSON.stringify(t.steps.map((s) => [s.title, s.durationSeconds ?? null]));
  if (n.familyId !== task.familyId || n.childId !== task.childId || n.skill !== task.skill || n.confirmation !== task.confirmation
    || Boolean(n.freeOrder) !== Boolean(task.freeOrder) || recurrence(n.recurrence) !== recurrence(task.recurrence) || choices(n) !== choices(task)) return null;
  const changes: TodayChanges = {};
  for (const field of ["title", "icon", "period", "time", "durationMinutes", "pieces"] as const) {
    // shortcut: tirar o horário ou os minutos "só hoje" grava `undefined`, que o jsonb descarta; o adaptador Supabase (S1-03) precisa gravar null
    if (n[field] !== task[field]) Object.assign(changes, { [field]: n[field] });
  }
  if (steps(n) !== steps(task)) changes.steps = n.steps;
  return changes;
}

/** "Só hoje" vale numa tarefa que se repete, com ocorrência hoje nesta versão, antes de a criança mexer nela. */
async function onlyTodayOpen(deps: TaskV2Deps, task: Task, today: string): Promise<boolean> {
  return task.recurrence.kind !== "uma_vez" && !task.endsOn && task.startsOn <= today && occursOn(task, today) && !(await keepsToday(deps, task, today));
}

export async function canEditOnlyToday(deps: TaskV2Deps, input: TaskActor & { taskId: TaskId }): Promise<boolean> {
  const task = await ownedTask(deps, input, input.taskId);
  return onlyTodayOpen(deps, task, await familyToday(deps, task.familyId));
}

/** "Só hoje" grava uma exceção `alterada` na ocorrência de hoje e devolve a tarefa como estava: amanhã a ocorrência segue a tarefa. */
export async function updateTask(deps: TaskV2Deps, input: TaskActor & { taskId: TaskId; version: number; applyTo: EditScope; task: TaskFields }): Promise<Task> {
  const old = await ownedTask(deps, input, input.taskId);
  if (old.version !== input.version) throw new DomainError("conflito_de_versao", "Tarefa alterada");
  if (old.archivedAt || old.endsOn) throw new DomainError("acao_nao_permitida", "Versão encerrada");
  if (input.task.familyId !== old.familyId) throw new DomainError("fora_da_familia", "Família não pode mudar");
  const today = await familyToday(deps, old.familyId);
  validate(input.task, today);
  if (input.applyTo === "so_hoje") {
    const changes = onlyTodayChanges(old, input.task);
    if (!changes || !await onlyTodayOpen(deps, old, today)) throw new DomainError("acao_nao_permitida", "Só hoje indisponível");
    if (!Object.keys(changes).length) return old;
    const exception: OccurrenceException = { familyId: old.familyId, childId: old.childId, createdBy: input.guardianId, taskId: old.id, date: today, kind: "alterada", changes };
    if (!await deps.exceptions.saveIfAbsent(exception, [old.id])) throw new DomainError("acao_nao_permitida", "Só hoje indisponível");
    return old;
  }
  if (input.applyTo !== "daqui_para_frente") throw new DomainError("acao_nao_permitida", "Escopo inválido");
  await validateChild(deps, input.task);
  const cut = await cutDate(deps, old, today);
  const split = old.startsOn < cut;
  const edited = { updatedBy: input.guardianId, updatedAt: deps.clock.now() };
  const result: Task = { ...normalize(input.task), id: split ? deps.ids.next() : old.id, seriesId: old.seriesId, startsOn: split ? cut : old.startsOn, version: split ? 1 : old.version + 1, ...edited };
  const previous = split ? { ...old, endsOn: addDays(cut, -1), version: old.version + 1, ...edited } : result;
  if (!await deps.tasksV2.replaceVersion(input.version, previous, split ? result : undefined)) throw new DomainError("conflito_de_versao", "Tarefa alterada");
  return result;
}

export async function archiveTask(deps: TaskV2Deps, input: TaskActor & { taskId: TaskId; version: number }): Promise<void> {
  const old = await ownedTask(deps, input, input.taskId);
  if (old.version !== input.version) throw new DomainError("conflito_de_versao", "Tarefa alterada");
  if (old.archivedAt || old.endsOn) throw new DomainError("acao_nao_permitida", "Versão encerrada");
  const cut = await cutDate(deps, old, await familyToday(deps, old.familyId));
  const now = deps.clock.now();
  const archived = { ...old, endsOn: addDays(cut, -1), archivedAt: now, version: old.version + 1, updatedBy: input.guardianId, updatedAt: now };
  if (!await deps.tasksV2.replaceVersion(input.version, archived)) throw new DomainError("conflito_de_versao", "Tarefa alterada");
}

/** A versão mais recente da série, mesmo arquivada: é a que o "Editar" abre e a que diz quem mexeu por último. */
export async function latestTaskVersion(deps: TaskV2Deps, input: TaskActor & { seriesId: TaskId }): Promise<Task> {
  const versions = await deps.tasksV2.listBySeries(input.seriesId);
  const latest = versions.reduce<Task | undefined>((a, b) => (!a || b.startsOn > a.startsOn ? b : a), undefined);
  if (!latest) throw new DomainError("nao_encontrado", "Tarefa não encontrada");
  await authorize(deps, input.guardianId, latest.familyId);
  return latest;
}

/**
 * A partir de quando uma edição "Daqui para frente" ou o arquivamento valem (seção 10 das regras de tarefas):
 * "hoje", ou amanhã porque a criança já começou a de hoje ("comecou") ou porque a de hoje tem exceção ("excecao").
 */
export async function taskEditCutoff(deps: TaskV2Deps, input: TaskActor & { taskId: TaskId }): Promise<"hoje" | "comecou" | "excecao"> {
  const task = await ownedTask(deps, input, input.taskId);
  return (await keepsToday(deps, task, await familyToday(deps, task.familyId))) ?? "hoje";
}

export interface DayOccurrence { task: Task; date: string; effectiveDate: string; situation: DaySituation; occurrence?: TaskOccurrence }

/** Recebe todas as versões, registros e exceções relevantes, inclusive adiamentos vindos de fora do período. */
export function occurrencesOn(childId: ChildId, date: string, today: string, tasks: Task[], occurrences: TaskOccurrence[], exceptions: OccurrenceException[]): DayOccurrence[] {
  const result: DayOccurrence[] = [];
  const archivedEnds = new Map(tasks.filter((t) => t.archivedAt && t.endsOn).map((t) => [t.seriesId, t.endsOn!]));
  for (const task of tasks.filter((t) => t.childId === childId)) {
    const candidates = new Set<string>();
    if (date >= task.startsOn && (!task.endsOn || date <= task.endsOn) && occursOn(task, date)) candidates.add(date);
    for (const e of exceptions) if (e.taskId === task.id && e.kind === "adiada" && e.postponedTo === date) candidates.add(e.date);
    for (const originalDate of candidates) {
      const exception = exceptions.find((e) => e.taskId === task.id && e.date === originalDate);
      if (exception?.kind === "cancelada" || (exception?.kind === "adiada" && exception.postponedTo !== date)) continue;
      const archivedEnd = archivedEnds.get(task.seriesId);
      if (archivedEnd && date > archivedEnd && (task.archivedAt || exception?.kind === "adiada")) continue;
      const occurrence = occurrences.find((o) => o.taskId === task.id && o.date === originalDate);
      const status = occurrence?.status ?? "a_fazer";
      const situation: DaySituation = date < today && status !== "feita" && status !== "aguardando" ? "nao_realizada" : status;
      const effectiveTask = exception?.kind === "alterada" ? { ...task, ...exception.changes } : task;
      result.push({ task: effectiveTask, date: originalDate, effectiveDate: date, situation, ...(occurrence ? { occurrence } : {}) });
    }
  }
  return result;
}

async function changeException(deps: TaskV2Deps, input: TaskActor & { taskId: TaskId; date: string; postponedTo?: string }, kind: "adiada" | "cancelada"): Promise<OccurrenceException> {
  const task = await ownedTask(deps, input, input.taskId);
  const today = await familyToday(deps, task.familyId);
  if (!validDate(input.date) || input.date < today || input.date < task.startsOn || (task.endsOn && input.date > task.endsOn) || !occursOn(task, input.date)) throw new DomainError("acao_nao_permitida", "Data inválida para a ocorrência");
  const [occurrence, previous] = await Promise.all([deps.occurrences.findByTaskAndDate(task.id, input.date), deps.exceptions.findByTaskAndDate(task.id, input.date)]);
  if (occurrence?.status === "aguardando" || occurrence?.status === "feita") throw new DomainError("status_invalido", "Ocorrência já enviada");
  if (previous) {
    if (previous.kind === kind && previous.postponedTo === input.postponedTo) return previous;
    throw new DomainError("acao_nao_permitida", "Ocorrência já tem exceção");
  }
  let seriesTaskIds = [task.id];
  if (kind === "adiada") {
    const target = input.postponedTo;
    if (!target || !validDate(target) || target <= input.date) throw new DomainError("acao_nao_permitida", "Data de adiamento inválida");
    const versions = await deps.tasksV2.listBySeries(task.seriesId);
    seriesTaskIds = versions.map((v) => v.id);
    if (versions.some((v) => target >= v.startsOn && (!v.endsOn || target <= v.endsOn) && occursOn(v, target))) throw new DomainError("acao_nao_permitida", "A tarefa já acontece nessa data");
    const exceptions = await deps.exceptions.listByTaskIds(seriesTaskIds);
    if (exceptions.some((e) => e.kind === "adiada" && e.postponedTo === target)) throw new DomainError("acao_nao_permitida", "Já existe ocorrência na data");
  }
  const exception: OccurrenceException = { familyId: task.familyId, childId: task.childId, createdBy: input.guardianId, taskId: task.id, date: input.date, kind, ...(input.postponedTo ? { postponedTo: input.postponedTo } : {}) };
  if (!await deps.exceptions.saveIfAbsent(exception, seriesTaskIds)) {
    const existing = await deps.exceptions.findByTaskAndDate(task.id, input.date);
    if (existing?.kind === kind && existing.postponedTo === input.postponedTo) return existing;
    throw new DomainError("acao_nao_permitida", "Ocorrência já tem exceção");
  }
  return exception;
}

export const postponeOccurrence = (deps: TaskV2Deps, input: TaskActor & { taskId: TaskId; date: string; postponedTo: string }) => changeException(deps, input, "adiada");
export const cancelOccurrence = (deps: TaskV2Deps, input: TaskActor & { taskId: TaskId; date: string }) => changeException(deps, input, "cancelada");

export async function restoreOccurrence(deps: TaskV2Deps, input: TaskActor & { taskId: TaskId; date: string }): Promise<void> {
  const task = await ownedTask(deps, input, input.taskId);
  if (!validDate(input.date) || input.date < await familyToday(deps, task.familyId)) throw new DomainError("acao_nao_permitida", "Data inválida ou já passou");
  const [exception, occurrence] = await Promise.all([deps.exceptions.findByTaskAndDate(task.id, input.date), deps.occurrences.findByTaskAndDate(task.id, input.date)]);
  if (!exception) return;
  if (exception.kind === "alterada" || occurrence?.status === "aguardando" || occurrence?.status === "feita") throw new DomainError("status_invalido", "Não é possível desfazer");
  await deps.exceptions.remove(task.id, input.date);
}
