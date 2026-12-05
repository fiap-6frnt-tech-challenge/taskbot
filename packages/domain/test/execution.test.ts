import { describe, expect, it } from "vitest";
import { advanceStep, approveCompletion, approveInBatch, chooseOption, getBalance, getSkillXp, getMyDayV2, pauseTask, reorderDay, requestHelp, resumeTask, reviewTogether, startTask, submitTask, timerDurationSeconds, timerFinished, type Task } from "../src";
import { createInMemoryDeps, familiaSouza, lancamentosDemo, lia, responsaveis, tarefasDemo } from "../src/testing";

const date = "2026-12-03";
const setup = (tasks = tarefasDemo) => createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: responsaveis, tasks, ledger: lancamentosDemo, now: new Date("2026-12-03T22:00:00Z") });
/** Saldo da Lia (12 peças no início, pelo extrato das fixtures). */
const pecas = async (d: ReturnType<typeof createInMemoryDeps>) => (await getBalance(d, { childId: lia.id })).pieces;
const input = (taskId: string) => ({ childId: lia.id, taskId, date });
const mochila = input("tarefa-mochila");
const dentes = input("tarefa-dentes");
async function finish(deps: ReturnType<typeof setup>, taskId: string) {
  const task = await deps.tasksV2.findById(taskId);
  await startTask(deps, input(taskId));
  for (let expectedStep = 0; expectedStep < task!.steps.length; expectedStep++) await advanceStep(deps, { ...input(taskId), expectedStep });
  return submitTask(deps, input(taskId));
}

describe("S1-05: execucao", () => {
  it("começar leva a ocorrência para em andamento na etapa 1", async () => {
    const d = setup(); expect(await startTask(d, mochila)).toMatchObject({ status: "em_andamento", stepIndex: 0 });
  });
  it("sair da tarefa pausa e guarda a etapa", async () => {
    const d = setup(); await startTask(d, mochila); await advanceStep(d, { ...mochila, expectedStep: 0 });
    expect(await pauseTask(d, { ...mochila, elapsedSeconds: 42 })).toMatchObject({ status: "pausada", stepIndex: 1, elapsedSeconds: 42 });
    expect(await resumeTask(d, mochila)).toMatchObject({ status: "em_andamento", stepIndex: 1, elapsedSeconds: 42 });
  });
  it("pedir ajuda em andamento pausa, marca e avisa", async () => {
    const d = setup(); await startTask(d, mochila); await advanceStep(d, { ...mochila, expectedStep: 0 });
    expect(await requestHelp(d, { ...mochila, elapsedSeconds: 10 })).toMatchObject({ status: "pausada", helpRequested: true, stepIndex: 1, elapsedSeconds: 10 });
    expect(d.notifications).toContainEqual({ type: "ajuda", payload: expect.objectContaining({ stepIndex: 1, stepCount: 3 }) });
    await requestHelp(d, mochila); expect(d.notifications.filter(n => n.type === "ajuda")).toHaveLength(1);
    const occurrence = (await d.occurrences.findByTaskAndDate(mochila.taskId, date))!;
    d.markHelpAlertRead(occurrence.id); await requestHelp(d, mochila);
    expect(d.notifications.filter(n => n.type === "ajuda")).toHaveLength(2);
  });
  it("fiz este passo repetido não pula etapa", async () => {
    const d = setup(); await startTask(d, mochila); await advanceStep(d, { ...mochila, expectedStep: 0 });
    expect((await advanceStep(d, { ...mochila, expectedStep: 0 })).stepIndex).toBe(1);
    await expect(advanceStep(d, { ...mochila, expectedStep: 2 })).rejects.toMatchObject({ code: "acao_nao_permitida" });
  });
  it("terminar com responsável confirma vai para a fila", async () => {
    const d = setup(); const sent = await finish(d, mochila.taskId);
    expect(sent.status).toBe("aguardando"); expect(await submitTask(d, mochila)).toEqual(sent);
    expect(d.notifications.filter(n => n.type === "fila")).toHaveLength(1);
  });
  it("terminar com automática credita na hora", async () => {
    const d = setup(); const done = await finish(d, dentes.taskId);
    expect(done).toMatchObject({ status: "feita", autonomy: "sozinho" }); await submitTask(d, dentes);
    expect(await pecas(d)).toBe(12 + 1);
  });
  it("aprovar credita uma vez e guarda quem aprovou", async () => {
    const d = setup(); const sent = await finish(d, mochila.taskId);
    const approved = await approveCompletion(d, { guardianId: "resp-ana", completionId: sent.id, autonomy: "sozinho" });
    expect(approved).toMatchObject({ status: "feita", approvedBy: "resp-ana" });
    expect(await approveCompletion(d, { guardianId: "resp-ana", completionId: sent.id, autonomy: "sozinho" })).toEqual(approved);
    await expect(approveCompletion(d, { guardianId: "resp-caio", completionId: sent.id, autonomy: "com_ajuda" })).rejects.toMatchObject({ code: "status_invalido", details: { by: "resp-ana" } });
    expect(await pecas(d)).toBe(12 + 3);
  });
  it("revisar juntos não altera saldo nem evolução", async () => {
    const d = setup(); const sent = await finish(d, mochila.taskId);
    expect(await reviewTogether(d, { guardianId: "resp-ana", completionId: sent.id })).toMatchObject({ status: "em_revisao", stepIndex: 3 });
    expect(await pecas(d)).toBe(12); expect((await getSkillXp(d, { childId: lia.id })).organizacao).toBe(0);
    await expect(approveCompletion(d, { guardianId: "resp-caio", completionId: sent.id, autonomy: "sozinho" })).rejects.toMatchObject({ code: "status_invalido" });
    expect(await resumeTask(d, mochila)).toMatchObject({ status: "em_andamento", stepIndex: 3 });
    expect((await submitTask(d, mochila)).status).toBe("aguardando");
    await approveCompletion(d, { guardianId: "resp-caio", completionId: sent.id, autonomy: "sozinho" });
    expect(await pecas(d)).toBe(12 + 3);
  });
  it("pedir ajuda antes de começar não manda para a fila", async () => {
    const d = setup(); expect((await requestHelp(d, mochila)).status).toBe("a_fazer");
    await requestHelp(d, { childId: lia.id });
    expect(d.notifications.filter(n => n.type === "fila")).toHaveLength(0);
    expect(await d.occurrences.listByChild(lia.id)).toHaveLength(1);
    expect(d.notifications.filter(n => n.type === "ajuda")).toHaveLength(2);
  });
  it("fim do relógio não muda o estado", async () => {
    const d = setup(); const task = (await d.tasksV2.findById(dentes.taskId))!; const occ = await startTask(d, dentes);
    expect(timerDurationSeconds({ ...task, durationMinutes: 5 }, occ)).toBe(300);
    expect(timerDurationSeconds(task, { stepIndex: 1 })).toBe(120);
    const before = await d.children.findById(lia.id); expect(timerFinished().bell).toBe(true);
    expect(await d.occurrences.findById(occ.id)).toEqual(occ); expect(await d.children.findById(lia.id)).toEqual(before);
  });
  it("tentativas proibidas: etapas incompletas, estados finais e revisao fora da fila", async () => {
    const d = setup(); await startTask(d, mochila);
    await expect(submitTask(d, mochila)).rejects.toMatchObject({ code: "acao_nao_permitida" });
    const occ = (await d.occurrences.findByTaskAndDate(mochila.taskId, date))!;
    await expect(reviewTogether(d, { guardianId: "resp-ana", completionId: occ.id })).rejects.toMatchObject({ code: "status_invalido" });
    await expect(approveCompletion(d, { guardianId: "resp-ana", completionId: occ.id, autonomy: "sozinho" })).rejects.toMatchObject({ code: "status_invalido" });
    await finish(d, mochila.taskId);
    await expect(startTask(d, mochila)).rejects.toMatchObject({ code: "status_invalido" });
    await expect(advanceStep(d, { ...mochila, expectedStep: 0 })).rejects.toMatchObject({ code: "status_invalido" });
    await approveCompletion(d, { guardianId: "resp-ana", completionId: occ.id, autonomy: "sozinho" });
    await expect(startTask(d, mochila)).rejects.toMatchObject({ code: "status_invalido" });
    await expect(advanceStep(d, { ...mochila, expectedStep: 0 })).rejects.toMatchObject({ code: "status_invalido" });
  });
  it("revisar em dia passado nao e permitido; aprovacao continua disponivel", async () => {
    const d = setup(); const sent = await finish(d, mochila.taskId); d.setNow(new Date("2026-12-04T15:00:00Z"));
    await expect(reviewTogether(d, { guardianId: "resp-ana", completionId: sent.id })).rejects.toMatchObject({ code: "acao_nao_permitida" });
    expect((await approveCompletion(d, { guardianId: "resp-ana", completionId: sent.id, autonomy: "sozinho" })).status).toBe("feita");
  });
  it("F1: Lia faz a rotina de quinta e recebe os creditos", async () => {
    const d = setup(); const a = await finish(d, dentes.taskId); const b = await finish(d, mochila.taskId);
    expect(a.status).toBe("feita"); expect(b.status).toBe("aguardando");
    await approveCompletion(d, { guardianId: "resp-ana", completionId: b.id, autonomy: "sozinho" });
    expect(await pecas(d)).toBe(16);
  });
  it("E2: Lia pede ajuda, continua e envia as duas tarefas", async () => {
    const d = setup();
    for (const item of [mochila, dentes]) {
      await startTask(d, item); await advanceStep(d, { ...item, expectedStep: 0 });
      await requestHelp(d, item); await resumeTask(d, item);
      await advanceStep(d, { ...item, expectedStep: 1 }); await advanceStep(d, { ...item, expectedStep: 2 });
      const sent = await submitTask(d, item);
      expect(sent.status).toBe(item === mochila ? "aguardando" : "feita");
      if (item === dentes) expect(sent.autonomy).toBe("com_ajuda");
      else expect((await approveInBatch(d, { guardianId: "resp-ana", completionIds: [sent.id], autonomy: "sozinho" })).approved[0]!.autonomy).toBe("com_ajuda");
    }
  });
  it("permite avancar e enviar a ocorrencia que estava em andamento na virada", async () => {
    const d = setup(); await startTask(d, mochila); d.setNow(new Date("2026-12-04T03:01:00Z"));
    await expect(pauseTask(d, mochila)).rejects.toMatchObject({ code: "acao_nao_permitida" });
    for (let expectedStep = 0; expectedStep < 3; expectedStep++) await advanceStep(d, { ...mochila, expectedStep });
    const sent = await submitTask(d, mochila); expect(sent.date).toBe(date);
    expect(await submitTask(d, mochila)).toEqual(sent);
  });
  it("escolher outra troca a opção até começar", async () => {
    const d = setup(); const choice = input("tarefa-atividade-noite");
    await expect(startTask(d, choice)).rejects.toMatchObject({ code: "acao_nao_permitida" });
    await chooseOption(d, { ...choice, choice: 0 }); await chooseOption(d, { ...choice, choice: 1 });
    expect((await getMyDayV2(d, { childId: lia.id })).periods.noite[0]!.task.title).toBe(tarefasDemo[2]!.choices![1].title);
    await startTask(d, choice);
    await expect(chooseOption(d, { ...choice, choice: 2 })).rejects.toMatchObject({ code: "status_invalido" });
    expect((await d.occurrences.listByChild(lia.id))).toHaveLength(1);
  });
  it("reordenar move só as tarefas com ordem livre", async () => {
    const base = tarefasDemo[0]!; const mk = (id: string, time?: string): Task => ({ ...base, id, seriesId: id, freeOrder: true, ...(time ? { time } : { time: undefined }) });
    const fixed = { ...base, id: "fixed", seriesId: "fixed", time: "19:30" };
    const d = setup([mk("a", "19:00"), fixed, mk("b"), mk("c")]);
    await reorderDay(d, { childId: lia.id, date, period: "noite", taskIds: ["c", "b", "a"] });
    const day = await getMyDayV2(d, { childId: lia.id });
    expect(day.periods.noite.map(i => i.task.id)).toEqual(["c", "fixed", "b", "a"]); expect(day.highlight!.task.id).toBe("c");
    await expect(reorderDay(d, { childId: lia.id, date, period: "noite", taskIds: ["fixed", "b", "a"] })).rejects.toMatchObject({ code: "acao_nao_permitida" });
  });
  it("ocorrencia adiada usa data efetiva para execucao e revisao", async () => {
    const task = { ...tarefasDemo[0]!, recurrence: { kind: "semanal" as const, weekdays: [1] as (0 | 1 | 2 | 3 | 4 | 5 | 6)[] } };
    const d = setup([task]);
    await d.exceptions.saveIfAbsent({ familyId: task.familyId, childId: lia.id, createdBy: "resp-ana", taskId: task.id, date: "2026-11-30", kind: "adiada", postponedTo: date }, [task.id]);
    const item = { ...mochila, date: "2026-11-30" };
    await startTask(d, item);
    for (let expectedStep = 0; expectedStep < 3; expectedStep++) await advanceStep(d, { ...item, expectedStep });
    const sent = await submitTask(d, item);
    expect(sent.date).toBe("2026-11-30");
    expect((await reviewTogether(d, { guardianId: "resp-ana", completionId: sent.id })).status).toBe("em_revisao");
  });
  it("aprovacao usa a copia da ocorrencia e bloqueia responsavel de outra familia", async () => {
    const d = createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: [...responsaveis, { id: "outra-familia", familyId: "outra", name: "Outro", email: "outro@example.com" }], tasks: tarefasDemo, now: new Date("2026-12-03T22:00:00Z") }); const sent = await finish(d, mochila.taskId);
    const task = (await d.tasksV2.findById(mochila.taskId))!;
    await d.tasksV2.replaceVersion(task.version, { ...task, pieces: 10, skill: "estudos", version: task.version + 1 });
    await expect(approveCompletion(d, { guardianId: "outra-familia", completionId: sent.id, autonomy: "sozinho" })).rejects.toMatchObject({ code: "fora_da_familia" });
    await approveCompletion(d, { guardianId: "resp-ana", completionId: sent.id, autonomy: "sozinho" });
    expect(await pecas(d)).toBe(3); // a cópia: 3 peças, não as 10 da versão nova
    expect(await getSkillXp(d, { childId: lia.id })).toMatchObject({ organizacao: 25, estudos: 0 });
  });
  it("pedir ajuda em revisao mantem as etapas e nao reabre a fila", async () => {
    const d = setup(); const sent = await finish(d, mochila.taskId);
    await reviewTogether(d, { guardianId: "resp-ana", completionId: sent.id });
    expect(await requestHelp(d, mochila)).toMatchObject({ status: "em_revisao", stepIndex: 3, helpRequested: true });
    expect(d.notifications.filter(n => n.type === "fila")).toHaveLength(1);
  });
  it("envio sem etapas funciona apos escolher e repete sem novo aviso", async () => {
    const d = setup(); const item = input("tarefa-atividade-noite");
    await expect(submitTask(d, item)).rejects.toMatchObject({ code: "acao_nao_permitida" });
    await chooseOption(d, { ...item, choice: 2 });
    const sent = await submitTask(d, item); expect(sent.status).toBe("aguardando");
    expect(await submitTask(d, item)).toEqual(sent); expect(d.notifications.filter(n => n.type === "fila")).toHaveLength(1);
  });

  it("continuar volta à mesma etapa", async () => {
    const d = setup(); await startTask(d, mochila); await advanceStep(d, { ...mochila, expectedStep: 0 });
    await pauseTask(d, { ...mochila, elapsedSeconds: 20 });
    expect(await resumeTask(d, mochila)).toMatchObject({ status: "em_andamento", stepIndex: 1, elapsedSeconds: 20 });
  });
  it("depois da revisão a criança continua e envia de novo", async () => {
    const d = setup(); const sent = await finish(d, mochila.taskId);
    await reviewTogether(d, { guardianId: "resp-ana", completionId: sent.id });
    expect((await resumeTask(d, mochila)).stepIndex).toBe(3);
    expect((await submitTask(d, mochila)).status).toBe("aguardando");
  });
  it("pedido de ajuda geral só gera o alerta", async () => {
    const d = setup(); await requestHelp(d, { childId: lia.id });
    expect(await d.occurrences.listByChild(lia.id)).toHaveLength(0);
    expect(d.notifications.map(n => n.type)).toEqual(["ajuda"]);
  });

});
