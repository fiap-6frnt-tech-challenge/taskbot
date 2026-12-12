import { describe, expect, it } from "vitest";
import {
  approveCompletion,
  approveEach,
  conflictFrom,
  getConfirmationQueue,
  undoApproval,
  type OccurrenceStatus,
  type Task,
  type TaskOccurrence,
} from "../src";
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo, theo } from "../src/testing";

const [ana, caio] = responsaveis as [(typeof responsaveis)[0], (typeof responsaveis)[0]];
const [mochila, dentes, atividade] = tarefasDemo as [Task, Task, Task];
const regar: Task = { ...dentes, id: "tarefa-regar", seriesId: "tarefa-regar", title: "Regar as plantas", icon: "planta", skill: "casa", steps: [], recurrence: { kind: "semanal", weekdays: [1, 3, 5] } };
const louca: Task = { ...dentes, id: "tarefa-louca", seriesId: "tarefa-louca", childId: theo.id, title: "Lavar a louça", icon: "louca", skill: "casa", pieces: 4, confirmation: "responsavel" };

const as = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`);

function ocorrencia(task: Task, date: string, status: OccurrenceStatus, extra: Partial<TaskOccurrence> = {}): TaskOccurrence {
  return {
    id: `${task.id}:${date}`, taskId: task.id, childId: task.childId, date, status, helpRequested: false, stepIndex: 0, elapsedSeconds: 0,
    xp: 0, approvalSeq: status === "feita" ? 1 : 0, title: task.title, skill: task.skill, pieces: task.pieces, ...extra,
  };
}

const familia = () =>
  createInMemoryDeps({
    families: [familiaSouza],
    children: [lia, theo],
    guardians: responsaveis,
    tasksV2: [mochila, dentes, atividade, regar, louca],
    occurrences: [
      ocorrencia(mochila, "2026-12-03", "aguardando", { submittedAt: as("2026-12-03", "07:31") }),
      ocorrencia(atividade, "2026-12-03", "aguardando", { choice: 0, helpRequested: true, submittedAt: as("2026-12-03", "13:52") }),
      ocorrencia(regar, "2026-12-02", "aguardando", { submittedAt: as("2026-12-03", "09:00") }),
      ocorrencia(louca, "2026-12-02", "aguardando", { submittedAt: as("2026-12-02", "20:10") }),
      ocorrencia(dentes, "2026-12-03", "feita", { autonomy: "sozinho", xp: 25, approvedBy: caio.id, approvedAt: as("2026-12-03", "08:02") }),
      ocorrencia(dentes, "2026-12-02", "feita", { autonomy: "sozinho", xp: 25, approvedBy: ana.id, approvedAt: as("2026-12-02", "08:00") }),
      ocorrencia(louca, "2026-12-03", "feita", { autonomy: "sozinho", xp: 25, approvedAt: as("2026-12-03", "12:00") }),
    ],
    exceptions: [{ familyId: familiaSouza.id, childId: lia.id, createdBy: ana.id, taskId: regar.id, date: "2026-12-02", kind: "adiada", postponedTo: "2026-12-03" }],
    now: as("2026-12-03", "18:00"),
  });

describe("S2-04: fila de confirmação", () => {
  it("junta as aguardando das crianças com a autonomia já marcada e o Revisar juntos só nas de hoje", async () => {
    const fila = await getConfirmationQueue(familia(), { familyId: familiaSouza.id });
    expect(fila.today).toBe("2026-12-03");
    expect(fila.awaiting.map((i) => [i.title, i.childName, i.icon, i.autonomy, i.canReview])).toEqual([
      ["Lavar a louça", "Theo", "louca", "sozinho", false],
      ["Arrumar a mochila", "Lia", "mochila", "sozinho", true],
      ["Regar as plantas", "Lia", "planta", "sozinho", true],
      ["Montar quebra-cabeça", "Lia", "quebraCabeca", "com_ajuda", true],
    ]);
  });

  it("aprovadas hoje: só as de um responsável, com o nome e o prazo do Desfazer", async () => {
    const fila = await getConfirmationQueue(familia(), { familyId: familiaSouza.id });
    expect(fila.approvedToday.map((i) => [i.title, i.approverName, i.undoUntil])).toEqual([["Escovar os dentes", "Caio", as("2026-12-03", "08:12")]]);
  });

  it("aprovar tira da fila e põe em aprovadas hoje; desfazer devolve", async () => {
    const deps = familia();
    await approveCompletion(deps, { guardianId: ana.id, completionId: `${mochila.id}:2026-12-03`, autonomy: "com_lembrete" });
    let fila = await getConfirmationQueue(deps, { familyId: familiaSouza.id });
    expect(fila.awaiting.map((i) => i.title)).not.toContain("Arrumar a mochila");
    expect(fila.approvedToday[0]).toMatchObject({ title: "Arrumar a mochila", approverName: "Ana", occurrence: { autonomy: "com_lembrete" } });

    await undoApproval(deps, { guardianId: ana.id, completionId: `${mochila.id}:2026-12-03` });
    fila = await getConfirmationQueue(deps, { familyId: familiaSouza.id });
    expect(fila.awaiting.map((i) => i.title)).toContain("Arrumar a mochila");
  });

  it("Aprovar todas respeita a autonomia de cada linha, inclusive onde a criança pediu ajuda", async () => {
    const deps = familia();
    const lote = await approveEach(deps, {
      guardianId: ana.id,
      items: [
        { completionId: `${mochila.id}:2026-12-03`, autonomy: "com_lembrete", helpRequested: false },
        { completionId: `${regar.id}:2026-12-02`, autonomy: "sozinho", helpRequested: false },
        { completionId: `${atividade.id}:2026-12-03`, autonomy: "sozinho", helpRequested: true },
        { completionId: `${louca.id}:2026-12-02`, autonomy: "sozinho", helpRequested: false },
      ],
    });
    expect(lote.alreadyDecided).toEqual([]);
    expect(Object.fromEntries(lote.approved.map((o) => [o.taskId, o.autonomy]))).toEqual({
      [mochila.id]: "com_lembrete",
      [regar.id]: "sozinho",
      [atividade.id]: "sozinho",
      [louca.id]: "sozinho",
    });
    expect((await getConfirmationQueue(deps, { familyId: familiaSouza.id })).awaiting).toEqual([]);
  });

  it("Aprovar todas com um item que outro responsável aprovou antes: os outros passam", async () => {
    const deps = familia();
    await approveCompletion(deps, { guardianId: caio.id, completionId: `${atividade.id}:2026-12-03`, autonomy: "com_ajuda" });
    const lote = await approveEach(deps, {
      guardianId: ana.id,
      items: [
        { completionId: `${mochila.id}:2026-12-03`, autonomy: "sozinho", helpRequested: false },
        { completionId: `${atividade.id}:2026-12-03`, autonomy: "sozinho", helpRequested: true },
      ],
    });
    expect(lote.approved.map((o) => o.taskId)).toEqual([mochila.id]);
    expect(lote.alreadyDecided.map((d) => d.occurrenceId)).toEqual([`${atividade.id}:2026-12-03`]);
  });

  it("lê quem fez a outra ação, quando e o estado atual no formato do banco", () => {
    expect(conflictFrom({ por: "Ana", em: "2026-12-03T21:02:00+00:00", estado: "feita" })).toEqual({ by: "Ana", at: new Date("2026-12-03T21:02:00Z"), status: "feita" });
    expect(conflictFrom({ por: "Ana", em: "amanhã" })).toBeNull();
    expect(conflictFrom({ status: "feita", by: ana.id })).toBeNull();
    expect(conflictFrom(undefined)).toBeNull();
  });
});
