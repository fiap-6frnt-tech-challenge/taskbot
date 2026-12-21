import { describe, expect, it } from "vitest";
import {
  approveCompletion, archiveReward, archiveTask, cancelOccurrence, chooseOption, completeRedemption, correctAutonomy,
  createReward, createTask, decideRedemption, postponeOccurrence, requestHelp, requestRedemption, reorderDay,
  restoreOccurrence, resumeTask, reviewTogether, saveAlertSettings, submitTask, undoApproval, updateReward, updateTask,
  type Task, type TaskFields,
} from "../src";
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo } from "../src/testing";

const now = new Date("2026-12-03T22:00:00Z");
const guardianId = responsaveis[0]!.id;
const task: Task = { ...tarefasDemo[0]!, steps: [] };
const choiceTask = tarefasDemo.find(t => t.choices)!;
const setup = (tasks: Task[] = [task, choiceTask]) => createInMemoryDeps({
  families: [familiaSouza], children: [lia], guardians: responsaveis, tasks, now,
});
const input = { childId: lia.id, date: "2026-12-03" };

describe("histórico no adaptador em memória", () => {
  it("registra criação, edição e arquivo de tarefa com ator e alterações, sem duplicar ações sem efeito", async () => {
    const deps = setup([]);
    const { id: _id, seriesId: _series, startsOn: _start, version: _version, ...fields } = task;
    const created = await createTask(deps, { guardianId, task: fields as TaskFields });
    const edited = await updateTask(deps, { guardianId, taskId: created.id, version: created.version,
      applyTo: "daqui_para_frente", task: { ...fields, title: "Título novo" } });
    await updateTask(deps, { guardianId, taskId: edited.id, version: edited.version,
      applyTo: "daqui_para_frente", task: { ...fields, title: "Título novo" } });
    await archiveTask(deps, { guardianId, taskId: edited.id, version: edited.version });

    const events = await deps.history.list(familiaSouza.id);
    expect(events.map(e => e.action)).toEqual(["arquivar", "editar", "criar"]);
    expect(events.every(e => e.guardianId === guardianId && e.childId === lia.id && e.entity === "tasks")).toBe(true);
    expect(events[1]!.data).toMatchObject({ antes: { title: task.title }, depois: { title: "Título novo" } });
    expect(events[0]!.data).toMatchObject({ tarefa: "Título novo", corte: "2026-12-03" });
    expect(await deps.history.list("outra-familia")).toEqual([]);

    (events[1]!.data.depois as { title: string }).title = "alterado fora";
    expect((await deps.history.list(familiaSouza.id))[1]!.data).toMatchObject({ depois: { title: "Título novo" } });
  });

  it("registra cancelamento e restauração de ocorrência uma vez, com o responsável correto", async () => {
    const deps = setup();
    const actor = { guardianId, taskId: task.id, date: input.date };
    await cancelOccurrence(deps, actor);
    await cancelOccurrence(deps, actor);
    await restoreOccurrence(deps, actor);
    await restoreOccurrence(deps, actor);
    const events = await deps.history.list(familiaSouza.id);
    expect(events.map(e => e.action)).toEqual(["restaurar", "hoje_nao"]);
    expect(events[0]).toMatchObject({ guardianId, childId: lia.id, entity: "occurrence_exceptions", data: { tarefa: task.title, data: input.date } });
    expect(events[0]!.entityId).toBe(events[1]!.entityId);
  });

  it("registra adiamento e não registra tentativas inválidas ou repetidas", async () => {
    const deps = setup();
    const actor = { guardianId, taskId: task.id, date: input.date, postponedTo: "2026-12-05" };
    await postponeOccurrence(deps, actor);
    await postponeOccurrence(deps, actor);
    await expect(cancelOccurrence(deps, { ...actor, guardianId: "inexistente" })).rejects.toMatchObject({ code: "nao_encontrado" });
    const events = await deps.history.list(familiaSouza.id);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ action: "adiar", guardianId, childId: lia.id,
      data: { tarefa: task.title, data: input.date, nova_data: "2026-12-05" } });
  });

  it("registra escolha, pedidos de ajuda e conclusão sem duplicar chamadas repetidas", async () => {
    const deps = setup();
    const choice = { ...input, taskId: choiceTask.id };
    await chooseOption(deps, { ...choice, choice: 0 });
    await chooseOption(deps, { ...choice, choice: 0 });
    await chooseOption(deps, { ...choice, choice: 1 });
    await requestHelp(deps, choice);
    await requestHelp(deps, choice);
    await requestHelp(deps, { childId: lia.id });
    await requestHelp(deps, { childId: lia.id });
    const sent = await submitTask(deps, choice);
    await submitTask(deps, choice);

    const events = await deps.history.list(familiaSouza.id);
    expect(events.map(e => e.action)).toEqual(["terminar", "pedir_ajuda", "pedir_ajuda", "escolher", "escolher"]);
    expect(events[0]).toMatchObject({ actorChildId: lia.id, entityId: sent.id, data: { confirmacao: "responsavel", estado: "aguardando" } });
    expect(events[1]).toMatchObject({ entity: "children", entityId: lia.id, data: { geral: true } });
    expect(events[2]).toMatchObject({ entity: "task_completions", entityId: sent.id, data: { etapa: 0 } });
    expect(events[3]!.data).toMatchObject({ opcao: 1, titulo: choiceTask.choices![1].title });
  });

  it("registra revisão, aprovação, correção e estorno com os detalhes de cada transição", async () => {
    const deps = setup();
    const sent = await submitTask(deps, { ...input, taskId: task.id });
    await reviewTogether(deps, { guardianId, completionId: sent.id });
    await resumeTask(deps, { ...input, taskId: task.id });
    await submitTask(deps, { ...input, taskId: task.id });
    const approved = await approveCompletion(deps, { guardianId, completionId: sent.id, autonomy: "sozinho" });
    await approveCompletion(deps, { guardianId, completionId: sent.id, autonomy: "sozinho" });
    await correctAutonomy(deps, { guardianId, completionId: sent.id, autonomy: "com_ajuda" });
    await undoApproval(deps, { guardianId, completionId: sent.id });
    await undoApproval(deps, { guardianId, completionId: sent.id });

    const events = await deps.history.list(familiaSouza.id);
    expect(events.map(e => e.action)).toEqual(["desfazer", "corrigir_autonomia", "aprovar", "terminar", "revisar", "terminar"]);
    expect(events[0]).toMatchObject({ guardianId, data: { autonomia: "com_ajuda", pecas: task.pieces } });
    expect(events[1]).toMatchObject({ guardianId, data: { antes: { autonomia: "sozinho", pontos: approved.xp }, depois: { autonomia: "com_ajuda", pontos: approved.xp } } });
    expect(events[2]).toMatchObject({ guardianId, data: { autonomia: "sozinho", pecas: task.pieces, pontos: approved.xp } });
    expect(events[4]).toMatchObject({ guardianId, data: {} });
  });

  it("registra um novo pedido de ajuda após a leitura do alerta anterior", async () => {
    const deps = setup();
    const occurrence = await requestHelp(deps, { ...input, taskId: task.id });
    await requestHelp(deps, { ...input, taskId: task.id });
    expect((await deps.history.list(familiaSouza.id)).filter(e => e.action === "pedir_ajuda")).toHaveLength(1);
    deps.markHelpAlertRead(occurrence.id);
    await requestHelp(deps, { ...input, taskId: task.id });
    const requests = (await deps.history.list(familiaSouza.id)).filter(e => e.action === "pedir_ajuda");
    expect(requests).toHaveLength(2);
    expect(requests.map(e => e.entityId)).toEqual([occurrence.id, occurrence.id]);
    expect(requests[1]!.data).toEqual({ etapa: null });
  });

  it("registra ordem do dia e confirmação automática somente quando mudam", async () => {
    const a = { ...task, id: "a", seriesId: "a", freeOrder: true };
    const b = { ...task, id: "b", seriesId: "b", freeOrder: true, confirmation: "automatica" as const };
    const deps = setup([a, b]);
    const order = { ...input, period: a.period, taskIds: ["b", "a"] };
    await reorderDay(deps, order);
    await reorderDay(deps, order);
    const completed = await submitTask(deps, { ...input, taskId: b.id });
    await submitTask(deps, { ...input, taskId: b.id });
    const events = await deps.history.list(familiaSouza.id);
    expect(events.map(e => e.action)).toEqual(["terminar", "reordenar"]);
    expect(events[0]).toMatchObject({ actorChildId: lia.id, entityId: completed.id, data: { confirmacao: "automatica", estado: "feita" } });
    expect(events[1]).toMatchObject({ actorChildId: lia.id, data: { periodo: a.period, ordem: ["b", "a"] } });
  });

  it("registra cadastros e trocas com os dados anteriores e posteriores", async () => {
    const deps = setup();
    const reward = await createReward(deps, { guardianId, title: "Filme", icon: "filme", cost: 1, familySeal: false });
    await updateReward(deps, { guardianId, rewardId: reward.id, title: "Filme novo" });
    await updateReward(deps, { guardianId, rewardId: reward.id, title: "Filme novo" });
    await deps.ledger.append({ id: "saldo", childId: lia.id, kind: "tarefa", amount: 2, refId: "passado", seq: 1, createdAt: now });
    const request = await requestRedemption(deps, { childId: lia.id, rewardId: reward.id });
    await decideRedemption(deps, { guardianId, redemptionId: request.id, approve: true });
    await completeRedemption(deps, { guardianId, redemptionId: request.id });
    await completeRedemption(deps, { guardianId, redemptionId: request.id });
    await archiveReward(deps, { guardianId, rewardId: reward.id });
    const events = await deps.history.list(familiaSouza.id);
    expect(events.map(e => e.action)).toEqual(["editar", "realizar_troca", "combinar_troca", "pedir_troca", "editar", "criar"]);
    expect(events[1]).toMatchObject({ guardianId, data: { titulo: "Filme novo", selo: false } });
    expect(events[2]).toMatchObject({ guardianId, data: { custo: 1, dia: null } });
    expect(events[3]).toMatchObject({ actorChildId: lia.id, data: { titulo: "Filme novo", custo: 1 } });
    expect(events[4]).toMatchObject({ guardianId, data: { antes: { title: "Filme" }, depois: { title: "Filme novo" } } });
  });

  it("registra edições diretas de perfil, agenda e preferências sem guardar PIN", async () => {
    const deps = setup();
    await deps.children.save({ ...lia, name: "Lia nova" }, guardianId);
    const event = { id: "agenda", familyId: lia.familyId, childId: lia.id, kind: "prova" as const, title: "Prova", date: input.date };
    await deps.schoolEvents.save(event, guardianId);
    await deps.schoolEvents.save({ ...event, title: "Prova de matemática" }, guardianId);
    const settings = { summaryTime: "19:00", modes: { ajuda: "na_hora", aguardando: "na_hora", troca: "na_hora", agenda: "na_hora", atrasada: "na_hora", resumo: "so_resumo" } } as const;
    await saveAlertSettings(deps, familiaSouza.id, settings, guardianId);
    await deps.childSession.setPin(guardianId, lia.id, "1234");
    const events = await deps.history.list(familiaSouza.id);
    expect(events.map(e => e.entity)).toEqual(["children", "families", "school_events", "school_events", "children"]);
    expect(events[0]).toMatchObject({ action: "trocar_pin", guardianId, data: {} });
    expect(events[2]).toMatchObject({ action: "editar", guardianId, data: { antes: { title: "Prova" }, depois: { title: "Prova de matemática" } } });
    expect(events[4]).toMatchObject({ action: "editar", guardianId, data: { antes: { name: "Lia" }, depois: { name: "Lia nova" } } });
    expect(JSON.stringify(events)).not.toContain("1234");
  });
});

describe("alerta de pendência", () => {
  it("fica visto quando a pendência acaba: revisar juntos, aprovar e decidir a troca", async () => {
    const deps = setup();
    const abertos = async (kind: string) => (await deps.alerts.list(familiaSouza.id)).filter(a => a.kind === kind && !a.readAt).length;
    const sent = await submitTask(deps, { ...input, taskId: task.id });
    expect(await abertos("aguardando")).toBe(1);
    await reviewTogether(deps, { guardianId, completionId: sent.id });
    expect(await abertos("aguardando")).toBe(0);
    await resumeTask(deps, { ...input, taskId: task.id });
    await submitTask(deps, { ...input, taskId: task.id });
    expect(await abertos("aguardando")).toBe(1);
    await approveCompletion(deps, { guardianId, completionId: sent.id, autonomy: "sozinho" });
    expect(await abertos("aguardando")).toBe(0);

    const reward = await createReward(deps, { guardianId, title: "Filme", icon: "ingresso", cost: 1, familySeal: false });
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: reward.id });
    expect(await abertos("troca")).toBe(1);
    await decideRedemption(deps, { guardianId, redemptionId: pedido.id, approve: false });
    expect(await abertos("troca")).toBe(0);
  });
});

describe("filtros e paginação do histórico", () => {
  const em = (minuto: number) => new Date(Date.UTC(2026, 11, 3, 12, minuto));
  const registro = (id: string, minuto: number, extra: Record<string, unknown>) =>
    ({ id, familyId: familiaSouza.id, action: "editar", entity: "tasks", data: {}, createdAt: em(minuto), ...extra });
  const deps = createInMemoryDeps({
    families: [familiaSouza], children: [lia], guardians: responsaveis, now,
    history: [
      registro("h1", 1, { guardianId, childId: lia.id }),
      registro("h2", 2, { actorChildId: lia.id, childId: lia.id, action: "pedir_troca", entity: "redemptions" }),
      registro("h3", 3, { guardianId: responsaveis[1]!.id, childId: "crianca-theo" }),
      registro("h4", 4, { guardianId, entity: "school_events", childId: "crianca-theo" }),
    ],
  });
  const ids = async (filtro: Parameters<typeof deps.history.list>[1]) => (await deps.history.list(familiaSouza.id, filtro)).map(e => e.id);

  it("filtra por criança, por quem fez, por tipo e por período", async () => {
    expect(await ids({ childId: lia.id })).toEqual(["h2", "h1"]);
    expect(await ids({ actor: { guardianId } })).toEqual(["h4", "h1"]);
    expect(await ids({ actor: { childId: lia.id } })).toEqual(["h2"]);
    expect(await ids({ entities: ["tasks", "redemptions"] })).toEqual(["h3", "h2", "h1"]);
    expect(await ids({ since: em(3) })).toEqual(["h4", "h3"]);
  });

  it("continua depois do último registro da página, sem repetir nem pular", async () => {
    expect(await ids({ limit: 2 })).toEqual(["h4", "h3"]);
    expect(await ids({ limit: 2, before: "h3" })).toEqual(["h2", "h1"]);
    expect(await ids({ before: "h1" })).toEqual([]);
    expect(await ids({ before: "sumiu" })).toEqual([]);
  });
});
