import { SKILL_XP_BY_AUTONOMY, type Autonomy, type GuardianId, type TaskOccurrence } from "../entities";
import { DomainError } from "../errors";
import type { ExecutionDeps } from "./execution";

export type ApproveCompletionDeps = ExecutionDeps;
export async function approveCompletion(deps: ApproveCompletionDeps, input: { guardianId: GuardianId; completionId: string; autonomy: Autonomy }): Promise<TaskOccurrence> {
  const occurrence = await deps.occurrences.findById(input.completionId);
  if (!occurrence) throw new DomainError("nao_encontrado", "Ocorrência não encontrada");
  const [task, child, guardian] = await Promise.all([deps.tasksV2.findById(occurrence.taskId), deps.children.findById(occurrence.childId), deps.guardians.findById(input.guardianId)]);
  if (!task || !child || !guardian) throw new DomainError("nao_encontrado", "Dados da tarefa não encontrados");
  if (guardian.familyId !== child.familyId || guardian.familyId !== task.familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");
  if (occurrence.status === "feita" && occurrence.approvedBy) return occurrence;
  if (occurrence.status !== "aguardando") throw new DomainError("status_invalido", "Ocorrência não está aguardando confirmação");
  const xp = SKILL_XP_BY_AUTONOMY[input.autonomy];
  if (xp === undefined) throw new DomainError("dados_invalidos", "autonomy");
  const approved: TaskOccurrence = { ...occurrence, status: "feita", autonomy: input.autonomy, approvedBy: guardian.id, approvedAt: deps.clock.now(), xp, approvalSeq: occurrence.approvalSeq + 1 };
  await deps.children.save({ ...child, pieces: child.pieces + occurrence.pieces, skillXp: { ...child.skillXp, [occurrence.skill]: child.skillXp[occurrence.skill] + xp } });
  await deps.occurrences.save(approved);
  return approved;
}
export async function approveInBatch(deps: ApproveCompletionDeps, input: { guardianId: GuardianId; completionIds: string[]; autonomy: Autonomy }): Promise<TaskOccurrence[]> {
  const results: TaskOccurrence[] = [];
  for (const completionId of input.completionIds) {
    const occurrence = await deps.occurrences.findById(completionId);
    results.push(await approveCompletion(deps, { guardianId: input.guardianId, completionId, autonomy: occurrence?.helpRequested ? "com_ajuda" : input.autonomy }));
  }
  return results;
}
