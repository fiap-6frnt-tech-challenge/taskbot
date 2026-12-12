import { describe, expect, it } from "vitest";
import {
  approveCompletion,
  approveInBatch,
  submitTask,
  startTask,
  advanceStep,
  decideRedemption,
  getMyDay,
  getWeekBoard,
  interfaceModeForAge,
  requestHelp,
  requestRedemption,
  pieceLevel,
  getBalance,
  getSkillXp,
  SKILL_XP_BY_AUTONOMY,
  animationsEnabled,
  DEFAULT_PREFERENCES,
} from "../src";
import { agendaDemo, createInMemoryDeps, familiaSouza, lancamentosDemo, lia, ocorrenciasDemo, recompensasDemo, responsaveis, tarefasDemo, theo } from "../src/testing";

// Quinta-feira, 3 de dezembro de 2026, 18h
const quinta = new Date(2026, 11, 3, 18, 0);

function setup() {
  return createInMemoryDeps({
    families: [familiaSouza],
    children: [lia, theo],
    guardians: responsaveis,
    tasks: tarefasDemo.filter((task) => task.id !== "tarefa-atividade-noite"),
    rewards: recompensasDemo,
    ledger: lancamentosDemo,
    occurrences: ocorrenciasDemo,
    schoolEvents: agendaDemo,
    now: quinta,
  });
}

async function completeTask(deps: ReturnType<typeof setup>, input: { childId: string; taskId: string }) {
  const task = await deps.tasksV2.findById(input.taskId);
  await startTask(deps, input);
  for (let expectedStep = 0; expectedStep < (task?.steps.length ?? 0) - 1; expectedStep++) await advanceStep(deps, { ...input, expectedStep });
  return submitTask(deps, input);
}

describe("interface por idade", () => {
  it("6 a 10 anos usam o Ateliê e 11 a 18 o Laboratório", () => {
    expect(interfaceModeForAge(6)).toBe("atelie");
    expect(interfaceModeForAge(10)).toBe("atelie");
    expect(interfaceModeForAge(11)).toBe("laboratorio");
  });
});

describe("concluir tarefa e fila de confirmação", () => {
  it("não permite ações em uma tarefa que não ocorre hoje", async () => {
    const deps = setup();
    deps.setNow(new Date("2026-12-05T15:00:00Z"));
    await expect(completeTask(deps, { childId: lia.id, taskId: "tarefa-mochila" })).rejects.toMatchObject({ code: "acao_nao_permitida" });
    await expect(requestHelp(deps, { childId: lia.id, taskId: "tarefa-mochila" })).rejects.toMatchObject({ code: "acao_nao_permitida" });
  });

  it("tarefa com confirmação do responsável vai para a fila e avisa os pais", async () => {
    const deps = setup();
    const c = await completeTask(deps, { childId: lia.id, taskId: "tarefa-mochila" });
    expect(c.status).toBe("aguardando");
    expect(deps.notifications).toContainEqual(expect.objectContaining({ type: "fila" }));
  });

  it("aprovar como 'fez sozinho' dá peças e mais evolução do que 'com ajuda'", async () => {
    const deps = setup();
    const c = await completeTask(deps, { childId: lia.id, taskId: "tarefa-mochila" });
    await approveCompletion(deps, { guardianId: "resp-ana", completionId: c.id, autonomy: "sozinho" });
    expect((await getBalance(deps, { childId: lia.id })).pieces).toBe(12 + 3);
    const xp = await getSkillXp(deps, { childId: lia.id });
    expect(xp.organizacao).toBe(90 + SKILL_XP_BY_AUTONOMY.sozinho);
    expect(pieceLevel(xp.organizacao)).toBe(2); // Hélice sobe ao Nv 2 (90 + 25)
  });

  it("registra quem aprovou", async () => {
    const deps = setup();
    const c = await completeTask(deps, { childId: lia.id, taskId: "tarefa-mochila" });
    const aprovada = await approveCompletion(deps, { guardianId: "resp-caio", completionId: c.id, autonomy: "com_lembrete" });
    expect(aprovada.approvedBy).toBe("resp-caio");
  });

  it("aprovação em lote mantém 'com ajuda' quando a criança pediu ajuda", async () => {
    const deps = setup();
    await requestHelp(deps, { childId: lia.id, taskId: "tarefa-mochila" });
    const c = await completeTask(deps, { childId: lia.id, taskId: "tarefa-mochila" });
    const { approved: [aprovada] } = await approveInBatch(deps, { guardianId: "resp-ana", completionIds: [c.id], autonomy: "sozinho" });
    expect(aprovada?.autonomy).toBe("com_ajuda");
  });

  it("tarefa automática é aprovada na hora", async () => {
    const deps = setup();
    const c = await completeTask(deps, { childId: lia.id, taskId: "tarefa-dentes" });
    expect(c.status).toBe("feita");
    expect(c.autonomy).toBe("sozinho");
  });
});

describe("pedir ajuda", () => {
  it("avisa o responsável e não conta como falha", async () => {
    const deps = setup();
    const c = await requestHelp(deps, { childId: lia.id, taskId: "tarefa-mochila" });
    expect(c.helpRequested).toBe(true);
    expect(c.status).toBe("a_fazer");
    expect(deps.notifications).toContainEqual(expect.objectContaining({ type: "ajuda" }));
  });
});

describe("loja de trocas", () => {
  it("o pedido reserva as peças, e elas só saem do saldo quando o responsável aprova", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 12, reserved: 10, available: 2 });
    await decideRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id, approve: true });
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 2, reserved: 0, available: 2 });
  });

  it("não deixa pedir sem saldo", async () => {
    const deps = setup();
    await expect(requestRedemption(deps, { childId: lia.id, rewardId: "rec-parque" })).rejects.toThrow("Faltam 38 peças");
  });
});

describe("meu dia e painel da semana", () => {
  it("usa a data da família antes e depois da meia-noite", async () => {
    const deps = setup();
    deps.setNow(new Date("2026-12-04T02:59:00Z"));
    expect((await getMyDay(deps, { childId: lia.id })).date).toBe("2026-12-03");
    expect((await completeTask(deps, { childId: lia.id, taskId: "tarefa-dentes" })).date).toBe("2026-12-03");
    deps.setNow(new Date("2026-12-04T03:00:00Z"));
    expect((await getMyDay(deps, { childId: lia.id })).date).toBe("2026-12-04");
    expect((await completeTask(deps, { childId: lia.id, taskId: "tarefa-dentes" })).date).toBe("2026-12-04");
  });

  it("monta a linha do tempo com uma atividade em destaque", async () => {
    const deps = setup();
    const dia = await getMyDay(deps, { childId: lia.id });
    expect(dia.mode).toBe("atelie");
    expect(dia.periods.manha.map((i) => i.task.title)).toEqual(["Escovar os dentes"]);
    expect(dia.periods.noite.map((i) => i.task.title)).toEqual(["Arrumar a mochila"]);
    expect(dia.highlight?.task.title).toBe("Escovar os dentes");
  });

  it("mostra feito, aguardando e pendente por dia e a agenda escolar", async () => {
    const deps = setup();
    await completeTask(deps, { childId: lia.id, taskId: "tarefa-dentes" });
    await completeTask(deps, { childId: lia.id, taskId: "tarefa-mochila" });
    const semana = await getWeekBoard(deps, { familyId: lia.familyId });
    const quintaLia = semana.find((s) => s.childId === lia.id)?.days.find((d) => d.date === "2026-12-03");
    expect(quintaLia).toEqual({ date: "2026-12-03", feito: 1, aguardando: 1, pendente: 0, naoRealizada: 0 });
    expect(semana.find((s) => s.childId === theo.id)?.schoolEvents).toHaveLength(1);
  });

  it("conta tarefas abertas dos dias anteriores como não realizadas", async () => {
    const semana = await getWeekBoard(setup(), { familyId: lia.familyId });
    expect(semana.find((s) => s.childId === lia.id)?.days.find((d) => d.date === "2026-12-02"))
      .toMatchObject({ pendente: 0, naoRealizada: 2 });
  });

  it("ordena tarefas sem horário depois das tarefas com horário", async () => {
    const { time: _time, ...semHorario } = tarefasDemo[1]!;
    const deps = setup();
    await deps.tasksV2.insert({ ...semHorario, id: "sem-horario", seriesId: "sem-horario" });
    const dia = await getMyDay(deps, { childId: lia.id });
    expect(dia.periods.manha.map((item) => item.task.id)).toEqual(["tarefa-dentes", "sem-horario"]);
  });
});

describe("baixo estímulo", () => {
  it("desliga animações pelo perfil ou pelo sistema", () => {
    expect(animationsEnabled(DEFAULT_PREFERENCES, false)).toBe(true);
    expect(animationsEnabled({ ...DEFAULT_PREFERENCES, lowStimulus: true }, false)).toBe(false);
    expect(animationsEnabled(DEFAULT_PREFERENCES, true)).toBe(false);
  });
});
