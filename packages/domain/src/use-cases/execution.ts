import { type ChildId, type DayPeriod, type GuardianId, type Task, type TaskId, type TaskOccurrence } from "../entities";
import { DomainError } from "../errors";
import type { ApprovalCommands, ChildRepository, Clock, DayOrderRepository, ExecutionCommands, FamilyRepository, GuardianNotifier, GuardianRepository, IdGenerator, OccurrenceActivity, OccurrenceExceptionRepository, OccurrenceRepository, TaskRepository } from "../ports";
import { addDays } from "./dates";
import { occurrencesOn } from "./task-v2";

export interface ExecutionDeps {
  tasksV2: TaskRepository;
  occurrences: OccurrenceRepository;
  exceptions: OccurrenceExceptionRepository;
  children: ChildRepository;
  families: FamilyRepository;
  guardians: GuardianRepository;
  notifier: GuardianNotifier;
  approvals: ApprovalCommands;
  execution?: ExecutionCommands;
  /** Serializa as transições em adaptadores que não oferecem transações no banco. */
  executionLock?: <T>(childId: ChildId, action: () => Promise<T>) => Promise<T>;
  clock: Clock;
  ids: IdGenerator;
}
export type ChildTaskInput = { childId: ChildId; taskId: TaskId; date?: string };
const failStatus = (): never => { throw new DomainError("status_invalido", "Estado da ocorrência não permite esta ação"); };
const failAction = (): never => { throw new DomainError("acao_nao_permitida", "Ação não permitida nesta ocorrência"); };

async function resolve(deps: ExecutionDeps, input: ChildTaskInput, overnight = false, repeatSubmission = false) {
  const task = await deps.tasksV2.findById(input.taskId);
  if (!task || task.childId !== input.childId) throw new DomainError("nao_encontrado", "Tarefa não encontrada");
  const family = await deps.families.findById(task.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const today = deps.clock.today(family.timezone);
  const versions = await deps.tasksV2.listBySeries(task.seriesId);
  const [occurrences, exceptions] = await Promise.all([deps.occurrences.listByChild(input.childId), deps.exceptions.listByTaskIds(versions.map(v => v.id))]);
  const supplied = input.date;
  const exception = supplied ? exceptions.find(e => e.taskId === task.id && e.date === supplied) : undefined;
  const effectiveDate = exception?.kind === "adiada" ? exception.postponedTo! : supplied ?? today;
  const day = occurrencesOn(input.childId, effectiveDate, today, versions, occurrences, exceptions)
    .find(item => item.task.id === task.id && (!supplied || item.date === supplied));
  if (!day) return failAction();
  if (effectiveDate !== today && !(overnight && addDays(effectiveDate, 1) === today && (day.occurrence?.status === "em_andamento" || (repeatSubmission && (day.occurrence?.status === "aguardando" || day.occurrence?.status === "feita"))) && day.occurrence?.startedAt)) return failAction();
  return { task: day.task, today, effectiveDate, date: day.date, occurrence: day.occurrence };
}
function fresh(deps: ExecutionDeps, task: Task, date: string): TaskOccurrence {
  return { id: deps.ids.next(), taskId: task.id, childId: task.childId, date, status: "a_fazer", stepIndex: 0, elapsedSeconds: 0, xp: 0, approvalSeq: 0, helpRequested: false, title: task.title, skill: task.skill, pieces: task.pieces };
}
async function save(deps: ExecutionDeps, occurrence: TaskOccurrence, activity?: OccurrenceActivity) { await deps.occurrences.save(occurrence, activity); return occurrence; }
function elapsed(value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 0) throw new DomainError("dados_invalidos", "elapsedSeconds");
  return value;
}

export async function startTask(deps: ExecutionDeps, input: ChildTaskInput): Promise<TaskOccurrence> {
  if (deps.executionLock) return deps.executionLock(input.childId, () => startTask({ ...deps, executionLock: undefined }, input));
  const { task, date, occurrence } = await resolve(deps, input);
  if (deps.execution) return deps.execution.start(task.id, date);
  const current = occurrence ?? fresh(deps, task, date);
  if (current.status === "em_andamento") return current;
  if (current.status !== "a_fazer") return failStatus();
  if (task.choices && current.choice === undefined) return failAction();
  return save(deps, { ...current, status: "em_andamento", startedAt: deps.clock.now() });
}
export async function advanceStep(deps: ExecutionDeps, input: ChildTaskInput & { expectedStep: number }): Promise<TaskOccurrence> {
  if (deps.executionLock) return deps.executionLock(input.childId, () => advanceStep({ ...deps, executionLock: undefined }, input));
  const { task, occurrence } = await resolve(deps, input, true);
  if (deps.execution && occurrence) return deps.execution.advance(occurrence.id, input.expectedStep);
  if (!occurrence || occurrence.status !== "em_andamento") return failStatus();
  if (!Number.isInteger(input.expectedStep) || input.expectedStep < 0 || input.expectedStep >= task.steps.length) return failAction();
  if (input.expectedStep < occurrence.stepIndex) return occurrence;
  if (input.expectedStep !== occurrence.stepIndex) return failAction();
  if (input.expectedStep === task.steps.length - 1) return failAction();
  return save(deps, { ...occurrence, stepIndex: occurrence.stepIndex + 1, elapsedSeconds: 0 });
}
export async function pauseTask(deps: ExecutionDeps, input: ChildTaskInput & { elapsedSeconds?: number }): Promise<TaskOccurrence> {
  if (deps.executionLock) return deps.executionLock(input.childId, () => pauseTask({ ...deps, executionLock: undefined }, input));
  const { occurrence } = await resolve(deps, input);
  if (deps.execution && occurrence) return deps.execution.pause(occurrence.id, input.elapsedSeconds ?? occurrence.elapsedSeconds);
  if (occurrence?.status === "pausada") return occurrence;
  if (!occurrence || occurrence.status !== "em_andamento") return failStatus();
  return save(deps, { ...occurrence, status: "pausada", elapsedSeconds: elapsed(input.elapsedSeconds, occurrence.elapsedSeconds) });
}
export async function resumeTask(deps: ExecutionDeps, input: ChildTaskInput): Promise<TaskOccurrence> {
  if (deps.executionLock) return deps.executionLock(input.childId, () => resumeTask({ ...deps, executionLock: undefined }, input));
  const { occurrence } = await resolve(deps, input);
  if (deps.execution && occurrence) return deps.execution.resume(occurrence.id);
  if (occurrence?.status === "em_andamento") return occurrence;
  if (!occurrence || (occurrence.status !== "pausada" && occurrence.status !== "em_revisao")) return failStatus();
  return save(deps, { ...occurrence, status: "em_andamento" });
}
export async function chooseOption(deps: ExecutionDeps, input: ChildTaskInput & { choice: 0 | 1 | 2 }): Promise<TaskOccurrence> {
  if (deps.executionLock) return deps.executionLock(input.childId, () => chooseOption({ ...deps, executionLock: undefined }, input));
  const { task, date, occurrence } = await resolve(deps, input);
  if (deps.execution) return deps.execution.choose(task.id, date, input.choice);
  if (!task.choices || ![0, 1, 2].includes(input.choice)) throw new DomainError("dados_invalidos", "choice");
  const current = occurrence ?? fresh(deps, task, date);
  if (current.choice === input.choice) return current;
  if (current.status !== "a_fazer") return failStatus();
  return save(deps, { ...current, choice: input.choice, title: task.choices[input.choice].title }, { action: "escolher", choice: input.choice });
}
export async function submitTask(deps: ExecutionDeps, input: ChildTaskInput): Promise<TaskOccurrence> {
  if (deps.executionLock) return deps.executionLock(input.childId, () => submitTask({ ...deps, executionLock: undefined }, input));
  const { task, date, occurrence } = await resolve(deps, input, true, true);
  if (deps.execution) return deps.execution.submit(task.id, date);
  const current = occurrence ?? fresh(deps, task, date);
  if (current.status === "aguardando" || current.status === "feita") return current;
  if (current.status !== "a_fazer" && current.status !== "em_andamento") return failStatus();
  if ((task.steps.length > 0 && (current.status !== "em_andamento" || current.stepIndex < task.steps.length - 1)) || (task.choices && current.choice === undefined)) return failAction();
  const submittedAt = deps.clock.now();
  if (task.confirmation === "responsavel") {
    const submitted = await save(deps, { ...current, status: "aguardando", submittedAt }, { action: "terminar", confirmation: task.confirmation });
    await deps.notifier.awaitingConfirmation({ familyId: task.familyId, completionId: submitted.id });
    return submitted;
  }
  return deps.approvals.completeAutomatic({ occurrence: { ...current, submittedAt } });
}
export async function requestHelp(deps: ExecutionDeps, input: ChildTaskInput & { elapsedSeconds?: number }): Promise<TaskOccurrence>;
export async function requestHelp(deps: ExecutionDeps, input: { childId: ChildId; taskId?: undefined }): Promise<void>;
export async function requestHelp(deps: ExecutionDeps, input: { childId: ChildId; taskId?: TaskId; date?: string; elapsedSeconds?: number }): Promise<TaskOccurrence | void> {
  if (deps.executionLock) return deps.executionLock<TaskOccurrence | void>(input.childId, async () => input.taskId
    ? requestHelp({ ...deps, executionLock: undefined }, { ...input, taskId: input.taskId })
    : requestHelp({ ...deps, executionLock: undefined }, { childId: input.childId }));
  if (!input.taskId) {
    if (deps.execution) { await deps.execution.requestHelp(); return; }
    const child = await deps.children.findById(input.childId);
    if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
    await deps.notifier.helpRequested({ familyId: child.familyId, childId: child.id });
    return;
  }
  const { task, date, occurrence } = await resolve(deps, { ...input, taskId: input.taskId });
  if (deps.execution) {
    const result = await deps.execution.requestHelp(task.id, date, occurrence?.stepIndex, input.elapsedSeconds);
    if (!result) throw new DomainError("nao_encontrado", "Ocorrência não encontrada");
    return result;
  }
  const current = occurrence ?? fresh(deps, task, date);
  if (current.status === "aguardando" || current.status === "feita") return failStatus();
  const updated = await save(deps, { ...current, helpRequested: true, status: current.status === "em_andamento" ? "pausada" : current.status, elapsedSeconds: elapsed(input.elapsedSeconds, current.elapsedSeconds) });
  await deps.notifier.helpRequested({ familyId: task.familyId, childId: input.childId, taskId: task.id, occurrenceId: updated.id, stepIndex: updated.stepIndex, stepCount: task.steps.length, historyStep: occurrence?.stepIndex ?? null });
  return updated;
}
export async function reviewTogether(deps: ExecutionDeps, input: { guardianId: GuardianId; completionId: string }): Promise<TaskOccurrence> {
  if (deps.execution) return deps.execution.review(input.completionId);
  if (deps.executionLock) {
    const current = await deps.occurrences.findById(input.completionId);
    if (!current) throw new DomainError("nao_encontrado", "Ocorrência não encontrada");
    return deps.executionLock(current.childId, () => reviewTogether({ ...deps, executionLock: undefined }, input));
  }
  const occurrence = await deps.occurrences.findById(input.completionId);
  if (!occurrence) throw new DomainError("nao_encontrado", "Ocorrência não encontrada");
  const [task, guardian] = await Promise.all([deps.tasksV2.findById(occurrence.taskId), deps.guardians.findById(input.guardianId)]);
  if (!task || !guardian) throw new DomainError("nao_encontrado", "Dados não encontrados");
  if (guardian.familyId !== task.familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");
  if (occurrence.status !== "aguardando") return failStatus();
  const family = await deps.families.findById(task.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const exception = await deps.exceptions.findByTaskAndDate(task.id, occurrence.date);
  const effective = exception?.kind === "adiada" ? exception.postponedTo : occurrence.date;
  if (effective !== deps.clock.today(family.timezone)) return failAction();
  return save(deps, { ...occurrence, status: "em_revisao" }, { action: "revisar", guardianId: input.guardianId });
}
/** Índice da etapa atual, começando em zero. Na última etapa, usa-se Terminei. */
export function timerDurationSeconds(task: Task, occurrence: Pick<TaskOccurrence, "stepIndex">): number | undefined {
  return task.steps[occurrence.stepIndex]?.durationSeconds ?? (task.durationMinutes === undefined ? undefined : task.durationMinutes * 60);
}
export function timerFinished(): { message: string; bell: true } {
  return { message: "O tempo acabou. O relógio é só um guia.", bell: true };
}
export async function reorderDay(deps: ExecutionDeps & { dayOrders: DayOrderRepository }, input: { childId: ChildId; date: string; period: DayPeriod; taskIds: TaskId[] }): Promise<TaskId[]> {
  if (deps.executionLock) return deps.executionLock(input.childId, () => reorderDay({ ...deps, executionLock: undefined }, input));
  if (deps.execution) return deps.execution.reorder(input.date, input.period, input.taskIds);
  const child = await deps.children.findById(input.childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  const family = await deps.families.findById(child.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  if (input.date !== deps.clock.today(family.timezone)) return failAction();
  const tasks = await deps.tasksV2.listByChild(child.id);
  const [occurrences, exceptions] = await Promise.all([deps.occurrences.listByChild(child.id), deps.exceptions.listByTaskIds(tasks.map(t => t.id))]);
  const eligible = occurrencesOn(child.id, input.date, input.date, tasks, occurrences, exceptions).filter(i => i.task.period === input.period && i.task.freeOrder).map(i => i.task.id);
  if (input.taskIds.length !== eligible.length || new Set(input.taskIds).size !== eligible.length || input.taskIds.some(id => !eligible.includes(id))) return failAction();
  await deps.dayOrders.save(child.id, input.date, input.period, input.taskIds);
  return input.taskIds;
}
