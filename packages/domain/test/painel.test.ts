import { describe, expect, it } from "vitest";
import {
  cancelOccurrence,
  getRobotPanel,
  getTodayBoard,
  getWeekBoard,
  postponeOccurrence,
  postponeTargets,
  chooseOption,
  reorderDay,
  restoreOccurrence,
  type Autonomy,
  type OccurrenceException,
  type OccurrenceStatus,
  type Task,
  type TaskOccurrence,
} from "../src";
import { agendaDemo, createInMemoryDeps, familiaSouza, lia, ocorrenciasDemo, responsaveis, tarefasDemo, theo } from "../src/testing";

/*
 * S2-05: a semana da Lia de segunda (30/11) a domingo (06/12), vista na quinta (03/12) às 15h.
 * Tarefas: dentes (todo dia), mochila (seg a sex), atividade da noite ("Eu escolho", todo dia),
 * ler (ter e qui) e regar (seg, qua e sex).
 */
const guardianId = responsaveis[0]!.id;
const [mochila, dentes, atividade] = tarefasDemo as [Task, Task, Task];
const serie = (id: string, campos: Partial<Task>): Task => ({ ...dentes, id, seriesId: id, ...campos });
const ler = serie("tarefa-ler", { title: "Ler 15 minutos", icon: "livro", skill: "estudos", steps: [], recurrence: { kind: "semanal", weekdays: [2, 4] }, period: "tarde", time: "15:30" });
const regar = serie("tarefa-regar", { title: "Regar as plantas", icon: "planta", skill: "casa", steps: [], recurrence: { kind: "semanal", weekdays: [1, 3, 5] }, period: "tarde", time: "17:00" });

const XP: Record<Autonomy, number> = { sozinho: 25, com_lembrete: 12, com_ajuda: 6 };
function ocorrencia(task: Task, date: string, status: OccurrenceStatus, extra: Partial<TaskOccurrence> = {}): TaskOccurrence {
  const autonomy = extra.autonomy;
  return {
    id: `${task.id}:${date}`, taskId: task.id, childId: lia.id, date, status, helpRequested: false, stepIndex: 0, elapsedSeconds: 0,
    xp: status === "feita" && autonomy ? XP[autonomy] : 0, approvalSeq: status === "feita" ? 1 : 0,
    title: task.title, skill: task.skill, pieces: task.pieces, ...extra,
  };
}

const excecao = (task: Task, date: string, kind: OccurrenceException["kind"], postponedTo?: string): OccurrenceException => ({
  familyId: familiaSouza.id, childId: lia.id, createdBy: guardianId, taskId: task.id, date, kind, ...(postponedTo ? { postponedTo } : {}),
});

const semana = () =>
  createInMemoryDeps({
    families: [familiaSouza],
    children: [lia, theo],
    guardians: responsaveis,
    tasksV2: [mochila, dentes, atividade, ler, regar],
    schoolEvents: agendaDemo,
    occurrences: [
      ...ocorrenciasDemo,
      // seg: a atividade da noite ficou sem fazer
      ocorrencia(dentes, "2026-11-30", "feita", { autonomy: "sozinho" }),
      ocorrencia(mochila, "2026-11-30", "feita", { autonomy: "com_ajuda", helpRequested: true }),
      ocorrencia(regar, "2026-11-30", "feita", { autonomy: "sozinho" }),
      // ter: a mochila ainda espera o responsável
      ocorrencia(dentes, "2026-12-01", "feita", { autonomy: "sozinho" }),
      ocorrencia(mochila, "2026-12-01", "aguardando"),
      ocorrencia(atividade, "2026-12-01", "feita", { autonomy: "com_lembrete", choice: 1 }),
      ocorrencia(ler, "2026-12-01", "feita", { autonomy: "sozinho" }),
      // qua: mochila e atividade sem fazer; regar foi adiada para quinta
      ocorrencia(dentes, "2026-12-02", "feita", { autonomy: "com_lembrete" }),
      // qui (hoje): dentes feita, mochila enviada cedo, atividade pausada pedindo ajuda
      ocorrencia(dentes, "2026-12-03", "feita", { autonomy: "sozinho" }),
      ocorrencia(mochila, "2026-12-03", "aguardando"),
      ocorrencia(atividade, "2026-12-03", "pausada", { helpRequested: true, choice: 0 }),
    ],
    exceptions: [excecao(regar, "2026-12-02", "adiada", "2026-12-03"), excecao(mochila, "2026-12-04", "cancelada")],
    now: new Date("2026-12-03T18:00:00Z"),
  });

const familia = { familyId: familiaSouza.id, childId: lia.id };

describe("S2-12: o que a criança escolheu, no painel", () => {
  it("segue a ordem que a criança trocou, sem mover as tarefas sem ordem livre", async () => {
    const livre = (id: string, time: string) => serie(id, { title: id, period: "tarde", time, freeOrder: true });
    const deps = createInMemoryDeps({
      families: [familiaSouza], children: [lia], guardians: responsaveis,
      tasksV2: [livre("a", "14:00"), serie("fixa", { title: "fixa", period: "tarde", time: "15:00" }), livre("b", "16:00"), livre("c", "17:00")],
      now: new Date("2026-12-03T18:00:00Z"),
    });
    const ordem = async () => (await getTodayBoard(deps, familia)).items.map((i) => i.task.id);
    expect(await ordem()).toEqual(["a", "fixa", "b", "c"]);
    await reorderDay(deps, { childId: lia.id, date: "2026-12-03", period: "tarde", taskIds: ["c", "a", "b"] });
    expect(await ordem()).toEqual(["c", "fixa", "a", "b"]);
  });

  it("o Eu escolho é uma tarefa só: as opções não escolhidas não contam nem como não realizadas", async () => {
    const deps = createInMemoryDeps({
      families: [familiaSouza], children: [lia], guardians: responsaveis, tasksV2: [{ ...atividade, startsOn: "2026-12-03" }],
      now: new Date("2026-12-03T18:00:00Z"),
    });
    const escolher = (choice: 0 | 1 | 2) => chooseOption(deps, { childId: lia.id, taskId: atividade.id, date: "2026-12-03", choice });
    await escolher(0);
    await escolher(1);
    const { items } = await getTodayBoard(deps, familia);
    expect(items.map((i) => i.choice?.title)).toEqual([atividade.choices![1].title]);
    deps.setNow(new Date("2026-12-04T18:00:00Z"));
    const [semanaDaLia] = await getWeekBoard(deps, { familyId: familiaSouza.id });
    expect(semanaDaLia!.days.find((d) => d.date === "2026-12-03")).toMatchObject({ pendente: 0, naoRealizada: 1 });
  });
});

describe("S2-05: painel da semana", () => {
  it("conta feito, aguardando, pendente e não realizado por dia; a adiada conta na nova data e a cancelada fica fora", async () => {
    const quadro = await getWeekBoard(semana(), { familyId: familiaSouza.id });
    const daLia = quadro.find((c) => c.childId === lia.id)!;
    expect(daLia.days).toEqual([
      { date: "2026-11-30", feito: 3, aguardando: 0, pendente: 0, naoRealizada: 1 },
      { date: "2026-12-01", feito: 3, aguardando: 1, pendente: 0, naoRealizada: 0 },
      { date: "2026-12-02", feito: 1, aguardando: 0, pendente: 0, naoRealizada: 2 },
      { date: "2026-12-03", feito: 1, aguardando: 1, pendente: 3, naoRealizada: 0 },
      { date: "2026-12-04", feito: 0, aguardando: 0, pendente: 3, naoRealizada: 0 },
      { date: "2026-12-05", feito: 0, aguardando: 0, pendente: 2, naoRealizada: 0 },
      { date: "2026-12-06", feito: 0, aguardando: 0, pendente: 2, naoRealizada: 0 },
    ]);
    // A agenda da escola entra na semana de quem tem o evento
    expect(quadro.find((c) => c.childId === theo.id)?.schoolEvents.map((e) => e.title)).toEqual(["Prova de Matemática"]);
  });

  it("Hoje: as tarefas do dia em ordem, com a escolha, o pedido de ajuda e o que o responsável pode fazer", async () => {
    const hoje = await getTodayBoard(semana(), familia);
    expect(hoje.date).toBe("2026-12-03");
    expect(hoje.items.map((i) => [i.task.title, i.date, i.situation, i.canChange])).toEqual([
      ["Escovar os dentes", "2026-12-03", "feita", false],
      ["Ler 15 minutos", "2026-12-03", "a_fazer", true],
      // Veio adiada de quarta: a data prevista já passou, então não se adia de novo
      ["Regar as plantas", "2026-12-02", "a_fazer", false],
      ["Atividade da noite", "2026-12-03", "pausada", true],
      // Enviada: Adiar e "Hoje não" somem
      ["Arrumar a mochila", "2026-12-03", "aguardando", false],
    ]);
    const atividadeDeHoje = hoje.items.find((i) => i.task.id === atividade.id)!;
    expect(atividadeDeHoje).toMatchObject({ helpRequested: true, choice: { title: "Montar quebra-cabeça" } });
    // Todo dia: não há dia livre para adiar, e a tela sugere "Hoje não"
    expect(atividadeDeHoje.postponeTargets).toEqual([]);
    expect(hoje.items.find((i) => i.task.id === ler.id)?.postponeTargets).toEqual(["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-09"]);
    expect(hoje.summary).toEqual({ feito: 1, aguardando: 1, pendente: 3, pediuAjuda: 1 });
  });

  it("os números de hoje batem com o dia de hoje do painel", async () => {
    const deps = semana();
    const [hoje, quadro] = await Promise.all([getTodayBoard(deps, familia), getWeekBoard(deps, { familyId: familiaSouza.id })]);
    const dia = quadro.find((c) => c.childId === lia.id)!.days.find((d) => d.date === hoje.date)!;
    expect(hoje.summary).toMatchObject({ feito: dia.feito, aguardando: dia.aguardando, pendente: dia.pendente });
  });

  it("Adiar para um dia oferecido: sai de hoje com o Desfazer e passa a contar na nova data", async () => {
    const deps = semana();
    await postponeOccurrence(deps, { guardianId, taskId: ler.id, date: "2026-12-03", postponedTo: "2026-12-05" });
    const hoje = await getTodayBoard(deps, familia);
    expect(hoje.items.find((i) => i.task.id === ler.id)).toMatchObject({ situation: "adiada", postponedTo: "2026-12-05", canChange: false, canRestore: true });
    expect(hoje.summary.pendente).toBe(2);
    const dias = (await getWeekBoard(deps, { familyId: familiaSouza.id })).find((c) => c.childId === lia.id)!.days;
    expect(dias[3]?.pendente).toBe(2);
    expect(dias[5]?.pendente).toBe(3);

    await restoreOccurrence(deps, { guardianId, taskId: ler.id, date: "2026-12-03" });
    expect((await getTodayBoard(deps, familia)).items.find((i) => i.task.id === ler.id)).toMatchObject({ situation: "a_fazer", canChange: true });
  });

  it("“Hoje não” fica na lista com o selo neutro, sai da conta e volta com o Desfazer", async () => {
    const deps = semana();
    await cancelOccurrence(deps, { guardianId, taskId: atividade.id, date: "2026-12-03" });
    const hoje = await getTodayBoard(deps, familia);
    expect(hoje.items.find((i) => i.task.id === atividade.id)).toMatchObject({ situation: "cancelada", canChange: false, canRestore: true, choice: { title: "Montar quebra-cabeça" } });
    expect(hoje.summary).toEqual({ feito: 1, aguardando: 1, pendente: 2, pediuAjuda: 0 });

    await restoreOccurrence(deps, { guardianId, taskId: atividade.id, date: "2026-12-03" });
    expect((await getTodayBoard(deps, familia)).summary).toEqual({ feito: 1, aguardando: 1, pendente: 3, pediuAjuda: 1 });
  });

  it("depois que a criança envia, o domínio recusa Adiar e “Hoje não” (status_invalido)", async () => {
    const deps = semana();
    await expect(cancelOccurrence(deps, { guardianId, taskId: mochila.id, date: "2026-12-03" })).rejects.toMatchObject({ code: "status_invalido" });
    await expect(postponeOccurrence(deps, { guardianId, taskId: mochila.id, date: "2026-12-03", postponedTo: "2026-12-05" })).rejects.toMatchObject({ code: "status_invalido" });
  });

  it("cada dia oferecido no Adiar é aceito pelo domínio, e um dia ocupado deixa de ser oferecido", () => {
    // Regar (seg, qua e sex) prevista para sex 04/12: sáb, dom, ter e qui da semana seguinte
    expect(postponeTargets([regar], [], "2026-12-04")).toEqual(["2026-12-05", "2026-12-06", "2026-12-08", "2026-12-10"]);
    expect(postponeTargets([regar], [excecao(regar, "2026-11-30", "adiada", "2026-12-05")], "2026-12-04")).toEqual(["2026-12-06", "2026-12-08", "2026-12-10"]);
    // Arquivada: nenhum dia depois do fim da série
    expect(postponeTargets([{ ...regar, endsOn: "2026-12-06", archivedAt: new Date() }], [], "2026-12-04")).toEqual(["2026-12-05", "2026-12-06"]);
  });

  it("não mostra a criança de outra família", async () => {
    await expect(getTodayBoard(semana(), { familyId: "outra-familia", childId: lia.id })).rejects.toMatchObject({ code: "fora_da_familia" });
    await expect(getRobotPanel(semana(), { familyId: "outra-familia", childId: lia.id })).rejects.toMatchObject({ code: "fora_da_familia" });
  });
});

describe("S2-05: cartão do robô", () => {
  it("“X de Y vezes por conta própria” por habilidade nas últimas 4 semanas, e a interface pela idade", async () => {
    const robo = await getRobotPanel(semana(), familia);
    expect(robo).toMatchObject({ mode: "atelie", fixed: false });
    expect(Object.fromEntries(robo.pieces.map((p) => [p.skill, p.mastery]))).toEqual({
      autocuidado: { own: 3, total: 4 },
      // Os pontos de partida da demonstração (com lembrete) e a mochila com ajuda
      organizacao: { own: 0, total: 2 },
      estudos: { own: 1, total: 1 },
      casa: { own: 1, total: 2 },
    });
    expect(robo.pieces.find((p) => p.skill === "organizacao")).toMatchObject({ xp: 96, level: 1 });
  });

  it("sem tarefas no período, o indicador é null (“Ainda sem tarefas nas últimas 4 semanas”), e o nível nunca desce", async () => {
    const deps = createInMemoryDeps({
      families: [familiaSouza],
      children: [{ ...theo, interfaceOverride: "atelie" }],
      guardians: responsaveis,
      occurrences: ocorrenciasDemo.filter((o) => o.childId === theo.id),
      achievements: [{ childId: theo.id, key: "nivel:casa:2", earnedAt: new Date("2026-11-01") }],
      now: new Date("2026-12-03T18:00:00Z"),
    });
    const robo = await getRobotPanel(deps, { familyId: familiaSouza.id, childId: theo.id });
    expect(robo).toMatchObject({ mode: "atelie", fixed: true });
    expect(robo.pieces.find((p) => p.skill === "casa")).toEqual({ skill: "casa", xp: 0, level: 2, mastery: null });
    expect(robo.pieces.find((p) => p.skill === "estudos")).toMatchObject({ xp: 40, mastery: { own: 0, total: 1 } });
  });
});
