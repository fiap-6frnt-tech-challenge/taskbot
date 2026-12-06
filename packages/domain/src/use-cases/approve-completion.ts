import { SKILL_XP_BY_AUTONOMY, type Autonomy, type Child, type CompletionId, type GuardianId, type LegacyTask, type LegacyTaskCompletion } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, LegacyCompletionRepository, GuardianRepository, LegacyTaskRepository } from "../ports";

export interface ApproveCompletionDeps {
  completions: LegacyCompletionRepository;
  tasks: LegacyTaskRepository;
  children: ChildRepository;
  guardians: GuardianRepository;
  clock: Clock;
}

/** Regra pura: peças vão para o saldo e a habilidade evolui conforme a autonomia. */
export function applyApproval(child: Child, task: LegacyTask, autonomy: Autonomy): Child {
  return {
    ...child,
    pieces: child.pieces + task.pieces,
    skillXp: { ...child.skillXp, [task.skill]: child.skillXp[task.skill] + SKILL_XP_BY_AUTONOMY[autonomy] },
  };
}

/** Fila de confirmação: o responsável aprova com 1 toque informando a autonomia. */
export async function approveCompletion(
  deps: ApproveCompletionDeps,
  input: { guardianId: GuardianId; completionId: CompletionId; autonomy: Autonomy },
): Promise<LegacyTaskCompletion> {
  const completion = await deps.completions.findById(input.completionId);
  if (!completion) throw new DomainError("nao_encontrado", "Registro não encontrado");
  if (completion.status === "feita") return completion;
  if (completion.status !== "aguardando") throw new DomainError("status_invalido", "Ocorrência não está aguardando confirmação");

  const [task, child, guardian] = await Promise.all([
    deps.tasks.findById(completion.taskId),
    deps.children.findById(completion.childId),
    deps.guardians.findById(input.guardianId),
  ]);
  if (!task || !child || !guardian) throw new DomainError("nao_encontrado", "Dados da tarefa não encontrados");
  if (guardian.familyId !== child.familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");

  const approved: LegacyTaskCompletion = {
    ...completion,
    status: "feita",
    autonomy: input.autonomy,
    approvedBy: guardian.id,
    approvedAt: deps.clock.now(),
  };
  await deps.children.save(applyApproval(child, task, input.autonomy));
  await deps.completions.save(approved);
  return approved;
}

/** Aprovação em lote. Pedidos com ajuda entram como "com ajuda". */
export async function approveInBatch(
  deps: ApproveCompletionDeps,
  input: { guardianId: GuardianId; completionIds: CompletionId[]; autonomy: Autonomy },
): Promise<LegacyTaskCompletion[]> {
  const results: LegacyTaskCompletion[] = [];
  for (const completionId of input.completionIds) {
    const completion = await deps.completions.findById(completionId);
    const autonomy = completion?.helpRequested ? "com_ajuda" : input.autonomy;
    results.push(await approveCompletion(deps, { guardianId: input.guardianId, completionId, autonomy }));
  }
  return results;
}
