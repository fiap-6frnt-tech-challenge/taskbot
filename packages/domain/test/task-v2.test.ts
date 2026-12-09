import { describe, expect, it } from "vitest";
import { archiveTask, assertChildOccurrenceAction, canEditOnlyToday, cancelOccurrence, completeTask, createTask, getMyDay, getMyDayV2, getWeekBoard, getWeekBoardV2, latestTaskVersion, listTasks, occurrencesOn, onlyTodayChanges, postponeOccurrence, restoreOccurrence, taskEditCutoff, toIsoDate, updateTask, type TaskFields, type TaskOccurrence, type Task } from "../src";
import { createInMemoryDeps, familiaSouza, lia, responsaveis } from "../src/testing";

const actor = { guardianId: "resp-ana", timezone: "America/Sao_Paulo" };
const base: TaskFields = {
  familyId: lia.familyId, childId: lia.id, title: "Mochila", icon: "mochila", skill: "organizacao",
  steps: [], recurrence: { kind: "semanal", weekdays: [1, 2, 3, 4, 5] }, period: "noite", time: "19:00",
  confirmation: "responsavel", pieces: 3, freeOrder: false,
};
const version: Task = { ...base, id: "t1", seriesId: "t1", startsOn: "2026-11-30", version: 1 };
const occurrence: TaskOccurrence = { id: "o1", taskId: "t1", childId: lia.id, date: "2026-12-03", status: "em_andamento", helpRequested: false, stepIndex: 1, elapsedSeconds: 42, xp: 0, approvalSeq: 0, title: "Mochila", skill: "organizacao", pieces: 3 };
const setup = (extra: Parameters<typeof createInMemoryDeps>[0] = {}) => createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: responsaveis, tasksV2: [version], now: new Date("2026-12-03T21:00:00Z"), ...extra });

describe("S1-04: tarefas e ocorrências", () => {
  it("usa o fuso da família na virada", () => {
    expect(toIsoDate(new Date("2026-12-04T02:59:00Z"), actor.timezone)).toBe("2026-12-03");
    expect(toIsoDate(new Date("2026-12-04T03:00:00Z"), actor.timezone)).toBe("2026-12-04");
  });

  it("usa o fuso persistido na família para criar e apresentar o dia", async () => {
    const deps = setup({ families: [{ ...familiaSouza, timezone: "Pacific/Kiritimati" }], tasksV2: [], now: new Date("2026-12-03T10:30:00Z") });
    const task = await createTask(deps, { ...actor, task: base });
    expect(task.startsOn).toBe("2026-12-04");
    expect((await getMyDay(deps, { childId: lia.id })).date).toBe("2026-12-04");
  });

  it("permite terminar ou marcar etapas após a virada somente se estava em andamento", () => {
    const date = { effectiveDate: "2026-12-03", today: "2026-12-04" };
    expect(() => assertChildOccurrenceAction({ ...date, status: "em_andamento", action: "marcar_etapa" })).not.toThrow();
    expect(() => assertChildOccurrenceAction({ ...date, status: "em_andamento", action: "terminar" })).not.toThrow();
    expect(() => assertChildOccurrenceAction({ ...date, status: "pausada", action: "terminar" })).toThrow(expect.objectContaining({ code: "acao_nao_permitida" }));
    expect(() => assertChildOccurrenceAction({ ...date, status: "em_andamento", action: "outra" })).toThrow(expect.objectContaining({ code: "acao_nao_permitida" }));
    expect(() => assertChildOccurrenceAction({ effectiveDate: "2026-12-05", today: date.today, status: "em_andamento", action: "terminar" })).toThrow(expect.objectContaining({ code: "acao_nao_permitida" }));
  });

  it("cria a tarefa hoje sem gerar ocorrências anteriores", async () => {
    const deps = setup({ tasksV2: [] });
    const task = await createTask(deps, { ...actor, task: base });
    expect(task.startsOn).toBe("2026-12-03");
    expect(occurrencesOn(lia.id, "2026-12-02", "2026-12-03", [task], [], [])).toHaveLength(0);
    expect(await listTasks(deps, { ...actor, childId: lia.id })).toEqual([task]);
    const board = await getWeekBoard(deps, { familyId: lia.familyId });
    expect(board[0]?.days[2]).toMatchObject({ date: "2026-12-02", naoRealizada: 0 });
    expect((await getMyDay(deps, { childId: lia.id })).periods.noite.map((item) => item.task.id)).toEqual([task.id]);
  });

  it.each([
    [{ title: " " }, "title"],
    [{ title: "a".repeat(61) }, "title"],
    [{ period: "manha", time: "12:00" }, "time"],
    [{ period: "tarde", time: "18:00" }, "time"],
    [{ period: "noite", time: "17:59" }, "time"],
    [{ time: "24:00" }, "time"],
    [{ durationMinutes: 0 }, "durationMinutes"],
    [{ durationMinutes: 121 }, "durationMinutes"],
    [{ pieces: 0 }, "pieces"],
    [{ pieces: 1.5 }, "pieces"],
    [{ recurrence: { kind: "semanal", weekdays: [] } }, "recurrence"],
    [{ recurrence: { kind: "semanal", weekdays: null } }, "recurrence"],
    [{ recurrence: { kind: "uma_vez", date: "2026-12-02" } }, "recurrence"],
    [{ recurrence: { kind: "uma_vez", date: "2026-02-30" } }, "recurrence"],
    [{ steps: Array.from({ length: 11 }, () => ({ title: "etapa" })) }, "steps"],
    [{ steps: [{ title: "a".repeat(81) }] }, "steps"],
    [{ choices: [{ title: "a", icon: "x" }] }, "choices"],
    [{ choices: null }, "choices"],
    [{ choices: [{ title: "a", icon: "x" }, { title: "b", icon: "x" }, { title: "c", icon: "x" }], steps: [{ title: "etapa" }] }, "choices"],
  ])("valida campos inválidos: %s", async (changes, field) => {
    await expect(createTask(setup(), { ...actor, task: { ...base, ...changes } as TaskFields })).rejects.toMatchObject({ code: "dados_invalidos", message: field });
  });

  it("os sete dias da semana equivalem à recorrência diária", async () => {
    const deps = setup({ tasksV2: [] });
    const task = await createTask(deps, { ...actor, task: { ...base, recurrence: { kind: "semanal", weekdays: [0, 1, 2, 3, 4, 5, 6] } } });
    expect(task.recurrence).toEqual({ kind: "diaria" });
  });

  it("rejeita responsável ou criança de outra família", async () => {
    const deps = setup({ guardians: [{ ...responsaveis[0]!, familyId: "outra" }] });
    await expect(createTask(deps, { ...actor, task: base })).rejects.toMatchObject({ code: "fora_da_familia" });
    const deps2 = setup({ children: [{ ...lia, familyId: "outra" }] });
    await expect(createTask(deps2, { ...actor, task: base })).rejects.toMatchObject({ code: "fora_da_familia" });
  });

  it("nega edição, arquivo e exceções a responsável de outra família", async () => {
    const deps = setup({ guardians: [{ ...responsaveis[0]!, familyId: "outra" }] });
    const input = { ...actor, taskId: "t1", date: "2026-12-03" };
    const actions = [
      () => updateTask(deps, { ...actor, taskId: "t1", version: 1, applyTo: "daqui_para_frente", task: base }),
      () => archiveTask(deps, { ...actor, taskId: "t1", version: 1 }),
      () => postponeOccurrence(deps, { ...input, postponedTo: "2026-12-05" }),
      () => cancelOccurrence(deps, input),
      () => restoreOccurrence(deps, input),
    ];
    for (const action of actions) await expect(action()).rejects.toMatchObject({ code: "fora_da_familia" });
  });

  it.each(["a_fazer", "em_andamento", "pausada", "em_revisao"] as const)(
    "ocorrência aberta de ontem aparece como não realizada: %s",
    (status) => {
      const yesterday = { ...occurrence, date: "2026-12-02", status };
      expect(occurrencesOn(lia.id, yesterday.date, "2026-12-03", [version], [yesterday], [])[0]?.situation).toBe("nao_realizada");
    },
  );

  it("editar o horário na quinta não altera segunda a quarta", async () => {
    const deps = setup();
    const changed = await updateTask(deps, { ...actor, taskId: version.id, version: 1, applyTo: "daqui_para_frente", task: { ...base, time: "20:00" } });
    expect(changed.startsOn).toBe("2026-12-03");
    expect(changed.version).toBe(1);
    expect((await deps.tasksV2.findById(version.id))?.endsOn).toBe("2026-12-02");
    expect((await deps.tasksV2.findById(version.id))?.version).toBe(2);
    const tasks = await deps.tasksV2.listByChild(lia.id);
    expect(occurrencesOn(lia.id, "2026-12-02", "2026-12-03", tasks, [], [])[0]).toMatchObject({ situation: "nao_realizada", task: { time: "19:00" } });
    expect(occurrencesOn(lia.id, "2026-12-03", "2026-12-03", tasks, [], [])[0]?.task.time).toBe("20:00");
  });

  it("preserva a ocorrência de hoje e corta amanhã quando já começou", async () => {
    const deps = setup({ occurrences: [occurrence] });
    expect(await taskEditCutoff(deps, { ...actor, taskId: version.id })).toBe("comecou");
    const changed = await updateTask(deps, { ...actor, taskId: version.id, version: 1, applyTo: "daqui_para_frente", task: { ...base, time: "20:00" } });
    expect(changed.startsOn).toBe("2026-12-04");
    expect((await deps.tasksV2.findById(version.id))?.endsOn).toBe("2026-12-03");
  });

  it("corta amanhã quando hoje recebeu uma ocorrência adiada", async () => {
    const mondayTask: Task = { ...version, recurrence: { kind: "semanal", weekdays: [1] } };
    const deps = setup({ tasksV2: [mondayTask], exceptions: [{ familyId: lia.familyId, childId: lia.id, createdBy: actor.guardianId, taskId: "t1", date: "2026-11-30", kind: "adiada", postponedTo: "2026-12-03" }] });
    expect(await taskEditCutoff(deps, { ...actor, taskId: "t1" })).toBe("excecao");
    const changed = await updateTask(deps, { ...actor, taskId: "t1", version: 1, applyTo: "daqui_para_frente", task: { ...base, recurrence: mondayTask.recurrence, title: "Mochila nova" } });
    expect(changed.startsOn).toBe("2026-12-04");
    expect((await listTasks(deps, { ...actor, childId: lia.id })).map((t) => t.id)).toEqual([changed.id]);
  });

  it("rejeita a segunda edição simultânea", async () => {
    const deps = setup();
    const call = () => updateTask(deps, { ...actor, taskId: version.id, version: 1, applyTo: "daqui_para_frente", task: { ...base, title: "Mochila nova" } });
    const results = await Promise.allSettled([call(), call()]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { code: "conflito_de_versao" } });
  });

  it("edição sem alterações preserva a versão existente", async () => {
    const deps = setup();
    const unchanged = await updateTask(deps, { ...actor, taskId: version.id, version: 1, applyTo: "daqui_para_frente", task: base });
    expect(unchanged).toEqual(version);
    expect(await deps.tasksV2.listBySeries(version.seriesId)).toEqual([version]);
  });

  it("a versão mais recente diz quem editou e quando, para a mensagem de conflito", async () => {
    const deps = setup();
    expect(await taskEditCutoff(deps, { ...actor, taskId: version.id })).toBe("hoje");
    await updateTask(deps, { guardianId: "resp-caio", taskId: version.id, version: 1, applyTo: "daqui_para_frente", task: { ...base, time: "20:00" } });
    expect(await latestTaskVersion(deps, { ...actor, seriesId: version.seriesId })).toMatchObject({ time: "20:00", updatedBy: "resp-caio", updatedAt: new Date("2026-12-03T21:00:00Z") });
    await expect(latestTaskVersion(deps, { guardianId: "resp-de-fora", seriesId: version.seriesId })).rejects.toMatchObject({ code: "nao_encontrado" });
  });

  it("(P1) Só hoje muda só a ocorrência do dia; a de amanhã segue a tarefa", async () => {
    const deps = setup();
    expect(await canEditOnlyToday(deps, { ...actor, taskId: version.id })).toBe(true);
    const result = await updateTask(deps, { ...actor, taskId: version.id, version: 1, applyTo: "so_hoje", task: { ...base, title: "Mochila e estojo", time: "20:30" } });
    expect(result).toEqual(version);
    const tasks = await deps.tasksV2.listByChild(lia.id);
    expect(tasks).toEqual([version]);
    const exceptions = await deps.exceptions.listByTaskIds([version.id]);
    expect(exceptions).toEqual([expect.objectContaining({ date: "2026-12-03", kind: "alterada", changes: { title: "Mochila e estojo", time: "20:30" } })]);
    expect(occurrencesOn(lia.id, "2026-12-03", "2026-12-03", tasks, [], exceptions)[0]?.task).toMatchObject({ title: "Mochila e estojo", time: "20:30" });
    expect(occurrencesOn(lia.id, "2026-12-04", "2026-12-03", tasks, [], exceptions)[0]?.task).toMatchObject({ title: "Mochila", time: "19:00" });
    // A de hoje agora tem exceção: o "Só hoje" fecha e o "Daqui para frente" passa a valer amanhã
    expect(await canEditOnlyToday(deps, { ...actor, taskId: version.id })).toBe(false);
    expect(await taskEditCutoff(deps, { ...actor, taskId: version.id })).toBe("excecao");
  });

  it("(P1) Só hoje não vale depois que a criança mexeu, sem ocorrência hoje, nem para criança, recorrência ou confirmação", async () => {
    const started = setup({ occurrences: [occurrence] });
    expect(await canEditOnlyToday(started, { ...actor, taskId: version.id })).toBe(false);
    await expect(updateTask(started, { ...actor, taskId: version.id, version: 1, applyTo: "so_hoje", task: { ...base, time: "20:00" } })).rejects.toMatchObject({ code: "acao_nao_permitida" });
    expect(await canEditOnlyToday(setup({ tasksV2: [{ ...version, recurrence: { kind: "semanal", weekdays: [0, 6] } }] }), { ...actor, taskId: version.id })).toBe(false);
    const deps = setup();
    for (const task of [{ ...base, childId: "outra" }, { ...base, recurrence: { kind: "diaria" } }, { ...base, confirmation: "automatica" }] as TaskFields[]) {
      await expect(updateTask(deps, { ...actor, taskId: version.id, version: 1, applyTo: "so_hoje", task })).rejects.toMatchObject({ code: "acao_nao_permitida" });
    }
    expect(await deps.exceptions.listByTaskIds([version.id])).toEqual([]);
  });

  it("Só hoje compara a recorrência normalizada e guarda só o que mudou", () => {
    expect(onlyTodayChanges({ ...version, recurrence: { kind: "diaria" } }, { ...base, recurrence: { kind: "semanal", weekdays: [1, 2, 3, 4, 5, 6, 0] } })).toEqual({});
    expect(onlyTodayChanges(version, { ...base, recurrence: { kind: "semanal", weekdays: [5, 4, 3, 2, 1] }, steps: [{ title: "Estojo" }] })).toEqual({ steps: [{ title: "Estojo" }] });
    expect(onlyTodayChanges(version, { ...base, skill: "casa" })).toBeNull();
  });

  it("Só hoje protege a versão e grava os campos removidos no histórico", async () => {
    const deps = setup();
    const { time: _time, ...semHorario } = base;
    await updateTask(deps, { ...actor, taskId: version.id, version: 1, applyTo: "so_hoje", task: semHorario });
    const [exception] = await deps.exceptions.listByTaskIds([version.id]);
    expect(exception?.changes).toEqual({ time: undefined });
    expect(occurrencesOn(lia.id, "2026-12-03", "2026-12-03", [version], [], [exception!])[0]?.task.time).toBeUndefined();
    expect((await deps.history.list(lia.familyId))[0]).toMatchObject({ action: "editar_so_hoje", guardianId: actor.guardianId, data: { depois: { time: null } } });

    const stale = setup();
    const changed = await updateTask(stale, { ...actor, taskId: version.id, version: 1, applyTo: "daqui_para_frente", task: { ...base, title: "Nova" } });
    await expect(stale.exceptions.saveIfAbsent({ familyId: lia.familyId, childId: lia.id, createdBy: actor.guardianId,
      taskId: version.id, date: "2026-12-03", kind: "alterada", changes: { title: "Hoje" } }, [version.id], 1))
      .rejects.toMatchObject({ code: "conflito_de_versao" });
    expect(changed.id).not.toBe(version.id);
  });

  it("edições simultâneas de Só hoje preservam apenas a primeira", async () => {
    const deps = setup();
    const edit = (title: string) => updateTask(deps, { ...actor, taskId: version.id, version: 1, applyTo: "so_hoje", task: { ...base, title } });
    const results = await Promise.allSettled([edit("Primeira"), edit("Segunda")]);
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find(r => r.status === "rejected")).toMatchObject({ reason: { code: "acao_nao_permitida" } });
    expect(await deps.exceptions.listByTaskIds([version.id])).toHaveLength(1);
    expect((await deps.history.list(lia.familyId)).filter(e => e.action === "editar_so_hoje")).toHaveLength(1);
  });

  it("adiar leva a ocorrência para a nova data com o progresso", async () => {
    const deps = setup({ occurrences: [occurrence] });
    await postponeOccurrence(deps, { ...actor, taskId: version.id, date: occurrence.date, postponedTo: "2026-12-05" });
    const exceptions = await deps.exceptions.listByTaskIds([version.id]);
    expect(occurrencesOn(lia.id, occurrence.date, occurrence.date, [version], [occurrence], exceptions)).toHaveLength(0);
    expect(occurrencesOn(lia.id, "2026-12-05", occurrence.date, [version], [occurrence], exceptions)[0]).toMatchObject({ date: occurrence.date, occurrence: { stepIndex: 1, elapsedSeconds: 42 } });
    await expect(postponeOccurrence(setup(), { ...actor, taskId: version.id, date: occurrence.date, postponedTo: "2026-12-04" })).rejects.toMatchObject({ code: "acao_nao_permitida" });
  });

  it("Meu dia e painel usam a ocorrência adiada e mantêm sua data prevista ao concluir", async () => {
    const deps = setup({ occurrences: [occurrence] });
    await postponeOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03", postponedTo: "2026-12-05" });
    expect((await getMyDay(deps, { childId: lia.id })).periods.noite).toHaveLength(0);
    deps.setNow(new Date("2026-12-05T20:00:00Z"));
    expect((await getMyDay(deps, { childId: lia.id })).periods.noite[0]).toMatchObject({ task: { id: "t1" }, date: "2026-12-03", effectiveDate: "2026-12-05", occurrence: { id: occurrence.id } });
    const sent = await completeTask(deps, { childId: lia.id, taskId: "t1" });
    expect(sent).toMatchObject({ id: occurrence.id, date: "2026-12-03", status: "aguardando" });
    expect(await deps.occurrences.findByTaskAndDate("t1", "2026-12-03")).toMatchObject({ stepIndex: 1, elapsedSeconds: 42 });
    const board = await getWeekBoard(deps, { familyId: lia.familyId });
    expect(board[0]?.days[5]).toMatchObject({ date: "2026-12-05", aguardando: 1 });
  });

  it("hoje não tira a ocorrência do dia e da conta do painel", async () => {
    const deps = setup();
    await cancelOccurrence(deps, { ...actor, taskId: version.id, date: "2026-12-03" });
    const day = await getMyDayV2(deps, { childId: lia.id });
    expect(day.periods.noite).toHaveLength(0);
    const board = await getWeekBoardV2(deps, { familyId: lia.familyId });
    expect(board[0]?.days[3]).toEqual({ date: "2026-12-03", feito: 0, aguardando: 0, pendente: 0, naoRealizada: 0 });
    expect(board[0]?.days[2]?.naoRealizada).toBe(1);
    await restoreOccurrence(deps, { ...actor, taskId: version.id, date: "2026-12-03" });
    expect((await getMyDayV2(deps, { childId: lia.id })).periods.noite).toHaveLength(1);
  });

  it("Meu dia e painel públicos excluem cancelamentos e voltam a mostrar após desfazer", async () => {
    const deps = setup();
    await cancelOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03" });
    expect((await getMyDay(deps, { childId: lia.id })).periods.noite).toHaveLength(0);
    expect((await getWeekBoard(deps, { familyId: lia.familyId }))[0]?.days[3]?.pendente).toBe(0);
    await expect(completeTask(deps, { childId: lia.id, taskId: "t1" })).rejects.toMatchObject({ code: "acao_nao_permitida" });
    await restoreOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03" });
    expect((await getMyDay(deps, { childId: lia.id })).periods.noite).toHaveLength(1);
  });

  it("mantém aguardando a ocorrência enviada em dia anterior", async () => {
    const yesterday = { ...occurrence, date: "2026-12-02", status: "aguardando" as const };
    const deps = setup({ occurrences: [yesterday] });
    const board = await getWeekBoardV2(deps, { familyId: lia.familyId });
    expect(board[0]?.days[2]).toMatchObject({ aguardando: 1, naoRealizada: 0 });
  });

  it("reaproveita a versão sem histórico antes do corte", async () => {
    const current = { ...version, startsOn: "2026-12-03" };
    const deps = setup({ tasksV2: [current] });
    const changed = await updateTask(deps, { ...actor, taskId: "t1", version: 1, applyTo: "daqui_para_frente", task: { ...base, time: "20:00" } });
    expect(changed).toMatchObject({ id: "t1", version: 2, startsOn: "2026-12-03", time: "20:00" });
    expect(await deps.tasksV2.listByChild(lia.id)).toHaveLength(1);
  });

  it("não adia nem cancela ocorrências enviadas ou de dias passados", async () => {
    const deps = setup({ occurrences: [{ ...occurrence, status: "aguardando" }] });
    await expect(cancelOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03" })).rejects.toMatchObject({ code: "status_invalido" });
    await expect(postponeOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03", postponedTo: "2026-12-05" })).rejects.toMatchObject({ code: "status_invalido" });
    await expect(cancelOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-02" })).rejects.toMatchObject({ code: "acao_nao_permitida" });
    await expect(postponeOccurrence(setup(), { ...actor, taskId: "t1", date: "2026-12-03", postponedTo: "2026-12-03" })).rejects.toMatchObject({ code: "acao_nao_permitida" });
    await expect(postponeOccurrence(setup(), { ...actor, taskId: "t1", date: "2026-12-03", postponedTo: "2026-12-02" })).rejects.toMatchObject({ code: "acao_nao_permitida" });
  });

  it("ações simultâneas não substituem uma exceção existente", async () => {
    const deps = setup();
    const results = await Promise.allSettled([
      cancelOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03" }),
      postponeOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03", postponedTo: "2026-12-05" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { code: "acao_nao_permitida" } });
    expect(await deps.exceptions.listByTaskIds(["t1"])).toHaveLength(1);
  });

  it("adiamentos simultâneos não ocupam a mesma data na série", async () => {
    const deps = setup();
    const results = await Promise.allSettled([
      postponeOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03", postponedTo: "2026-12-05" }),
      postponeOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-04", postponedTo: "2026-12-05" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { code: "acao_nao_permitida" } });
    expect(await deps.exceptions.listByTaskIds(["t1"])).toHaveLength(1);
  });

  it("desfazer o adiamento volta para o dia previsto", async () => {
    const deps = setup();
    await postponeOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03", postponedTo: "2026-12-05" });
    await restoreOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03" });
    expect((await getMyDayV2(deps, { childId: lia.id })).periods.noite).toHaveLength(1);
  });

  it("não adianta a tarefa para um dia ocupado pela versão seguinte", async () => {
    const first: Task = { ...version, recurrence: { kind: "semanal", weekdays: [4] }, endsOn: "2026-12-04" };
    const next: Task = { ...version, id: "t2", startsOn: "2026-12-05", recurrence: { kind: "diaria" }, version: 2 };
    const deps = setup({ tasksV2: [first, next] });
    await expect(postponeOccurrence(deps, { ...actor, taskId: "t1", date: "2026-12-03", postponedTo: "2026-12-05" })).rejects.toMatchObject({ code: "acao_nao_permitida" });
  });

  it("arquivar também esconde adiamentos de uma versão anterior", async () => {
    const first: Task = { ...version, endsOn: "2026-12-02" };
    const next: Task = { ...version, id: "t2", startsOn: "2026-12-03", version: 2 };
    const deps = setup({ tasksV2: [first, next], exceptions: [{ familyId: lia.familyId, childId: lia.id, createdBy: actor.guardianId, taskId: "t1", date: "2026-12-02", kind: "adiada", postponedTo: "2026-12-05" }] });
    await archiveTask(deps, { ...actor, taskId: "t2", version: 2 });
    const board = await getWeekBoardV2(deps, { familyId: lia.familyId });
    expect(board[0]?.days[5]?.pendente).toBe(0);
  });

  it("arquivar tira os próximos dias e mantém o histórico", async () => {
    const deps = setup({ occurrences: [occurrence] });
    await archiveTask(deps, { ...actor, taskId: version.id, version: 1 });
    const tasks = await deps.tasksV2.listByChild(lia.id);
    expect(occurrencesOn(lia.id, "2026-12-03", "2026-12-03", tasks, [occurrence], [])).toHaveLength(1);
    expect(occurrencesOn(lia.id, "2026-12-04", "2026-12-03", tasks, [occurrence], [])).toHaveLength(0);
  });

  it("ordena tarefas com horário antes das sem horário", async () => {
    const untimed = { ...version, id: "t2", seriesId: "t2", time: undefined };
    const deps = setup({ tasksV2: [untimed, version] });
    const day = await getMyDayV2(deps, { childId: lia.id });
    expect(day.periods.noite.map((i) => i.task.id)).toEqual(["t1", "t2"]);
  });
});
