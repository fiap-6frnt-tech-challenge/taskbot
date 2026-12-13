import { toIsoDate } from "../date-math";
import type { Autonomy, FamilyId, OccurrenceException, Task, TaskOccurrence } from "../entities";
import { DomainError } from "../errors";
import type { GuardianRepository } from "../ports";
import { effectiveDateOf, UNDO_WINDOW_MINUTES } from "./approve-completion";
import { loadChildRoutine, type ViewDeps } from "./occurrence-views";

export type ConfirmationQueueDeps = Pick<ViewDeps, "children" | "families" | "tasksV2" | "occurrences" | "exceptions" | "clock"> & {
  guardians: GuardianRepository;
};

interface QueueEntry {
  occurrence: TaskOccurrence;
  childName: string;
  title: string;
  icon?: string;
}

export interface AwaitingItem extends QueueEntry {
  autonomy: Autonomy;
  /** "Revisar juntos" só no dia da ocorrência: depois, a criança não tem mais como refazer (ADR-001). */
  canReview: boolean;
}

export interface ApprovedItem extends QueueEntry {
  approverName: string;
  undoUntil: Date;
}

export interface ConfirmationQueue {
  today: string;
  timezone: string;
  awaiting: AwaitingItem[];
  approvedToday: ApprovedItem[];
}

function presentation(occurrence: TaskOccurrence, tasks: Task[], exceptions: OccurrenceException[]) {
  const task = tasks.find((t) => t.id === occurrence.taskId);
  const choice = occurrence.choice !== undefined ? task?.choices?.[occurrence.choice] : undefined;
  const changed = exceptions.find((e) => e.kind === "alterada" && e.taskId === occurrence.taskId && e.date === occurrence.date)?.changes;
  const icon = choice?.icon ?? changed?.icon ?? task?.icon;
  return { title: choice?.title ?? occurrence.title, ...(icon ? { icon } : {}) };
}

const time = (date?: Date) => date?.getTime() ?? 0;

export async function getConfirmationQueue(deps: ConfirmationQueueDeps, input: { familyId: FamilyId }): Promise<ConfirmationQueue> {
  const family = await deps.families.findById(input.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const today = deps.clock.today(family.timezone);
  const children = await deps.children.listByFamily(family.id);
  const routines = await Promise.all(children.map((child) => loadChildRoutine(deps, child.id)));

  const awaiting: AwaitingItem[] = [];
  const approved: (QueueEntry & { approvedBy: string; approvedAt: Date })[] = [];
  children.forEach((child, i) => {
    const { tasks, occurrences, exceptions } = routines[i]!;
    for (const occurrence of occurrences) {
      const entry = { occurrence, childName: child.name, ...presentation(occurrence, tasks, exceptions) };
      if (occurrence.status === "aguardando") {
        awaiting.push({
          ...entry,
          autonomy: occurrence.helpRequested ? "com_ajuda" : "sozinho",
          canReview: effectiveDateOf(occurrence, exceptions) === today,
        });
      } else if (occurrence.status === "feita" && occurrence.approvedBy && occurrence.approvedAt && toIsoDate(occurrence.approvedAt, family.timezone) === today) {
        approved.push({ ...entry, approvedBy: occurrence.approvedBy, approvedAt: occurrence.approvedAt });
      }
    }
  });

  const names = new Map(
    await Promise.all(
      [...new Set(approved.map((a) => a.approvedBy))].map(async (id) => [id, (await deps.guardians.findById(id))?.name ?? "Outro responsável"] as const),
    ),
  );
  awaiting.sort((a, b) => time(a.occurrence.submittedAt) - time(b.occurrence.submittedAt));
  approved.sort((a, b) => b.approvedAt.getTime() - a.approvedAt.getTime());
  return {
    today,
    timezone: family.timezone,
    awaiting,
    approvedToday: approved.map(({ approvedBy, approvedAt, ...entry }) => ({
      ...entry,
      approverName: names.get(approvedBy)!,
      undoUntil: new Date(approvedAt.getTime() + UNDO_WINDOW_MINUTES * 60_000),
    })),
  };
}
