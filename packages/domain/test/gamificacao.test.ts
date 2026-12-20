import { describe, expect, it } from "vitest";
import {
  approveCompletion,
  archiveReward,
  cancelRedemption,
  completeRedemption,
  createReward,
  decideRedemption,
  rescheduleRedemption,
  earnsConstancyBonus,
  evaluateAchievements,
  getBalance,
  getSkillXp,
  getStatement,
  levelProgress,
  listAchievements,
  markAchievementSeen,
  mascotStage,
  masteryIndicator,
  pieceLevel,
  requestRedemption,
  shiftIsoDate,
  undoApproval,
  updateReward,
  weekStartOf,
  DomainError,
  SKILL_XP_BY_AUTONOMY,
  type DoneTaskFacts,
  type LedgerEntry,
  type TaskOccurrence,
} from "../src";
import { createInMemoryDeps, familiaSouza, lancamentosDemo, lia, ocorrenciasDemo, recompensasDemo, responsaveis, tarefasDemo, theo, type InMemorySeed } from "../src/testing";

// Quinta-feira, 3 de dezembro de 2026, 18h (gamificacao.md, seção 18)
const quinta = new Date(2026, 11, 3, 18, 0);
const as = (hora: number, minuto: number, dia = 3) => new Date(2026, 11, dia, hora, minuto);

const outraFamilia = { id: "resp-outra", familyId: "fam-outra", name: "Bia", email: "bia@example.com" };

/** Saldo inicial de uma criança como uma tarefa passada. */
const saldo = (childId: string, pieces: number): LedgerEntry => ({
  id: `saldo-${childId}`,
  childId,
  kind: "tarefa",
  amount: pieces,
  refId: `passada-${childId}`,
  seq: 1,
  createdBy: "resp-ana",
  createdAt: new Date(2026, 10, 20, 19, 0),
});

function setup(ledger: LedgerEntry[] = lancamentosDemo, extra: InMemorySeed = {}) {
  return createInMemoryDeps({
    children: [lia, theo],
    guardians: [...responsaveis, outraFamilia],
    rewards: recompensasDemo,
    ledger,
    now: quinta,
    ...extra,
  });
}

async function codigo(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (error instanceof DomainError) return { code: error.code, message: error.message, details: error.details };
    throw error;
  }
  throw new Error("esperava um DomainError");
}

/** N tarefas de Organização feitas, uma por dia a partir de `inicio`, ou várias no mesmo dia quando passam de `dias`. */
function feitas(n: number, autonomy: DoneTaskFacts["autonomy"], inicio: string, dias = n): DoneTaskFacts[] {
  return Array.from({ length: n }, (_, i) => ({
    date: shiftIsoDate(inicio, i % dias),
    skill: "organizacao" as const,
    autonomy,
    helpRequested: false,
  }));
}

const xpDe = (done: DoneTaskFacts[]) => ({
  estudos: 0,
  autocuidado: 0,
  casa: 0,
  organizacao: done.reduce((sum, d) => sum + SKILL_XP_BY_AUTONOMY[d.autonomy], 0),
});

describe("pontos, níveis e estágios", () => {
  it("as peças são as mesmas em qualquer autonomia, e os pontos valem 25, 12 e 6", () => {
    expect(SKILL_XP_BY_AUTONOMY).toEqual({ sozinho: 25, com_lembrete: 12, com_ajuda: 6 });
  });

  it("a peça sobe de nível a cada 100 pontos", () => {
    expect([0, 99, 100, 199, 200, 299, 300, 950].map((xp) => pieceLevel(xp))).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
  });

  it("o nível nunca desce: fica no maior já alcançado", () => {
    expect(pieceLevel(90, 2)).toBe(2);
    expect(pieceLevel(250, 2)).toBe(3);
  });

  it("a barra mostra o progresso dentro do nível e some no Nv 4", () => {
    expect(levelProgress(115, 2)).toEqual({ current: 15, goal: 100 }); // G1
    expect(levelProgress(285, 3)).toEqual({ current: 85, goal: 100 });
    expect(levelProgress(90, 2)).toEqual({ current: 0, goal: 100 }); // G4: depois do Desfazer
    expect(levelProgress(102, 2)).toEqual({ current: 2, goal: 100 });
    expect(levelProgress(320, 4)).toBeNull();
  });

  it("o estágio geral é a média dos níveis das 4 peças, arredondada para baixo", () => {
    const estagio = (organizacao: 1 | 2 | 3 | 4, autocuidado: 1 | 2 | 3 | 4, estudos: 1 | 2 | 3 | 4, casa: 1 | 2 | 3 | 4) =>
      mascotStage({ organizacao, autocuidado, estudos, casa });
    expect(estagio(1, 1, 1, 1)).toBe(1);
    expect(estagio(2, 1, 1, 1)).toBe(1);
    expect(estagio(4, 3, 2, 3)).toBe(3);
    expect(estagio(4, 4, 4, 1)).toBe(3);
    expect(estagio(4, 4, 4, 4)).toBe(4);
  });
});

describe("G2 · Cenário D: quantidade não é domínio", () => {
  const hoje = "2026-12-03";
  const lia12 = feitas(12, "sozinho", "2026-11-22");
  const theo30 = feitas(30, "com_ajuda", "2026-11-06", 28);

  it("Cenário D: autonomia evolui mais que quantidade", () => {
    expect(lia12.length * 3).toBe(36);
    expect(theo30.length * 3).toBe(90); // Theo tem mais peças
    expect(xpDe(lia12).organizacao).toBe(300);
    expect(xpDe(theo30).organizacao).toBe(180);
    expect(pieceLevel(300)).toBe(4); // Turbo
    expect(pieceLevel(180)).toBe(2); // Beta
    expect(masteryIndicator(lia12, "organizacao", hoje)).toEqual({ own: 12, total: 12 });
    expect(masteryIndicator(theo30, "organizacao", hoje)).toEqual({ own: 0, total: 30 });
  });

  it("Lia ganha 3 patentes, a Antena dourada e os Óculos aurora; Theo, 1 página do manual", () => {
    expect(evaluateAchievements({ xp: xpDe(lia12), done: lia12, earned: [] }).sort()).toEqual(
      ["nivel:organizacao:2", "nivel:organizacao:3", "nivel:organizacao:4", "rara:antena_dourada", "rara:oculos_aurora"].sort(),
    );
    expect(evaluateAchievements({ xp: xpDe(theo30), done: theo30, earned: [] })).toEqual(["nivel:organizacao:2"]);
  });

  it("a Antena dourada chega no 7º dia com tarefa feita por conta própria, seguidos ou não", () => {
    const seis = feitas(6, "sozinho", "2026-11-22");
    expect(evaluateAchievements({ xp: xpDe(seis), done: seis, earned: [] })).not.toContain("rara:antena_dourada");
    const seteAlternados = Array.from({ length: 7 }, (_, i) => ({ ...seis[0]!, date: shiftIsoDate("2026-11-10", i * 2) }));
    expect(evaluateAchievements({ xp: xpDe(seteAlternados), done: seteAlternados, earned: [] })).toContain("rara:antena_dourada");
  });
});

describe("indicador de domínio", () => {
  const hoje = "2026-12-03";

  it("conta as últimas 4 semanas, contando hoje, já com as correções", () => {
    const done: DoneTaskFacts[] = [
      { date: shiftIsoDate(hoje, -27), skill: "organizacao", autonomy: "sozinho", helpRequested: false },
      { date: shiftIsoDate(hoje, -28), skill: "organizacao", autonomy: "sozinho", helpRequested: false },
      { date: hoje, skill: "organizacao", autonomy: "com_lembrete", helpRequested: false },
      { date: hoje, skill: "estudos", autonomy: "sozinho", helpRequested: false },
    ];
    expect(masteryIndicator(done, "organizacao", hoje)).toEqual({ own: 1, total: 2 });
  });

  it("sem tarefas no período, não mostra 0 de 0", () => {
    expect(masteryIndicator([], "casa", hoje)).toBeNull();
  });
});

describe("conquistas", () => {
  it("pedir ajuda dá o Adesivo estrela na primeira vez", () => {
    const comAjuda: DoneTaskFacts[] = [{ date: "2026-12-04", skill: "autocuidado", autonomy: "com_ajuda", helpRequested: true }];
    const xp = { estudos: 0, organizacao: 0, autocuidado: 31, casa: 0 };
    expect(evaluateAchievements({ xp, done: comAjuda, earned: [] })).toEqual(["rara:adesivo_estrela"]);
    expect(evaluateAchievements({ xp, done: comAjuda, earned: ["rara:adesivo_estrela"] })).toEqual([]);
  });

  it("nenhuma regra tira conquista: abaixo do piso, o nível ganho continua", () => {
    const xp = { estudos: 0, organizacao: 90, autocuidado: 0, casa: 0 };
    expect(evaluateAchievements({ xp, done: [], earned: ["nivel:organizacao:2"] })).toEqual([]);
  });

  it("a conquista celebra uma vez", async () => {
    const deps = createInMemoryDeps({
      achievements: [{ childId: lia.id, key: "nivel:organizacao:2", earnedAt: quinta }],
      now: quinta,
    });
    const [antes] = await listAchievements(deps, { childId: lia.id });
    expect(antes?.seenAt).toBeUndefined();

    deps.setNow(as(18, 30));
    await markAchievementSeen(deps, { childId: lia.id, keys: ["nivel:organizacao:2"] });
    deps.setNow(as(19, 0));
    await markAchievementSeen(deps, { childId: lia.id, keys: ["nivel:organizacao:2"] });
    const [depois] = await listAchievements(deps, { childId: lia.id });
    expect(depois?.seenAt).toEqual(as(18, 30));
  });

  it("trocar de interface mantém as conquistas", async () => {
    const deps = createInMemoryDeps({
      children: [lia],
      achievements: [{ childId: lia.id, key: "nivel:organizacao:2", earnedAt: quinta }],
      now: quinta,
    });
    await deps.children.save({ ...lia, interfaceOverride: "laboratorio" });
    expect((await listAchievements(deps, { childId: lia.id })).map((a) => a.key)).toEqual(["nivel:organizacao:2"]);
  });
});

describe("G7 · Bônus de constância", () => {
  const dia = (date: string): DoneTaskFacts => ({ date, skill: "organizacao", autonomy: "com_ajuda", helpRequested: false });
  const semana = "2026-11-30";

  it("bônus com 5 dias na semana, seguidos ou não", () => {
    expect(weekStartOf("2026-12-04")).toBe(semana);
    expect(weekStartOf("2026-12-06")).toBe(semana); // domingo fecha a semana
    expect(weekStartOf("2026-11-30")).toBe(semana);
    const quatro = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03"].map(dia);
    expect(earnsConstancyBonus(quatro, semana)).toBe(false);
    expect(earnsConstancyBonus([...quatro, dia("2026-12-04")], semana)).toBe(true);
    const alternados = ["2026-11-30", "2026-12-01", "2026-12-03", "2026-12-04", "2026-12-06"].map(dia);
    expect(earnsConstancyBonus(alternados, semana)).toBe(true); // Variação C
  });

  it("vale a data da ocorrência, e não a da aprovação", () => {
    // Variação D: a mochila de sexta, aprovada na segunda, conta para a semana de 30/11
    expect(weekStartOf("2026-12-04")).toBe(semana);
    expect(earnsConstancyBonus(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-07"].map(dia), semana)).toBe(false);
  });

  it("vários registros no mesmo dia contam como um dia", () => {
    expect(earnsConstancyBonus(Array.from({ length: 6 }, () => dia("2026-12-01")), semana)).toBe(false);
  });
});

describe("trocas", () => {
  it("pedir reserva as peças e avisa os responsáveis", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    expect(pedido).toMatchObject({ status: "aguardando", cost: 10 });
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 12, reserved: 10, available: 2 });
    expect(deps.notifications).toContainEqual({ type: "troca", payload: { familyId: lia.familyId, childId: lia.id, redemptionId: pedido.id } });
  });

  it("aprovar debita uma vez, com o dia combinado", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    const combinado = await decideRedemption(deps, { guardianId: "resp-caio", redemptionId: pedido.id, approve: true, scheduledFor: "2026-12-04" });
    expect(combinado).toMatchObject({ status: "combinada", decidedBy: "resp-caio", decidedAt: quinta, scheduledFor: "2026-12-04" });
    await decideRedemption(deps, { guardianId: "resp-caio", redemptionId: pedido.id, approve: true });
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 2, reserved: 0, available: 2 });
  });

  it("mudar o dia combinado não muda o estado nem o saldo; só vale na troca combinada", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    expect((await codigo(rescheduleRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id, scheduledFor: "2026-12-05" }))).code).toBe("status_invalido");
    await decideRedemption(deps, { guardianId: "resp-caio", redemptionId: pedido.id, approve: true, scheduledFor: "2026-12-04" });
    const mudado = await rescheduleRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id, scheduledFor: "2026-12-05" });
    expect(mudado).toMatchObject({ status: "combinada", decidedBy: "resp-caio", scheduledFor: "2026-12-05" });
    expect((await rescheduleRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id })).scheduledFor).toBeUndefined();
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 2, reserved: 0, available: 2 });
    expect((await codigo(rescheduleRedemption(deps, { guardianId: outraFamilia.id, redemptionId: pedido.id }))).code).toBe("fora_da_familia");
  });

  it("recusar libera a reserva", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    const recusado = await decideRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id, approve: false });
    expect(recusado.status).toBe("recusada");
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 12, reserved: 0, available: 12 });
  });

  it("cancelar libera a reserva", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    const cancelado = await cancelRedemption(deps, { childId: lia.id, redemptionId: pedido.id });
    expect(cancelado).toMatchObject({ status: "cancelada", cancelledAt: quinta });
    expect(await cancelRedemption(deps, { childId: lia.id, redemptionId: pedido.id })).toEqual(cancelado);
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 12, reserved: 0, available: 12 });
  });

  it("a criança só cancela o próprio pedido, e só enquanto ele aguarda", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    expect((await codigo(cancelRedemption(deps, { childId: theo.id, redemptionId: pedido.id }))).code).toBe("nao_encontrado");
    await decideRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id, approve: true });
    expect((await codigo(cancelRedemption(deps, { childId: lia.id, redemptionId: pedido.id }))).code).toBe("status_invalido");
  });

  it("realizar só depois de combinada", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    expect((await codigo(completeRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id }))).code).toBe("status_invalido");
  });

  it("a experiência precisa estar ativa e ser da família; o responsável, da família", async () => {
    const deps = setup();
    await archiveReward(deps, { guardianId: "resp-ana", rewardId: "rec-filme" });
    expect((await codigo(requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" }))).code).toBe("nao_encontrado");
    expect((await codigo(requestRedemption(deps, { childId: lia.id, rewardId: "nao-existe" }))).code).toBe("nao_encontrado");

    const sorvete = await createReward(deps, { guardianId: "resp-ana", title: "Sorvete", icon: "sorvete", cost: 5, familySeal: false });
    const pedido = await requestRedemption(deps, { childId: theo.id, rewardId: sorvete.id });
    expect((await codigo(decideRedemption(deps, { guardianId: outraFamilia.id, redemptionId: pedido.id, approve: true }))).code).toBe(
      "fora_da_familia",
    );
  });

  it("mudar o custo ou arquivar não muda os pedidos que já existem", async () => {
    const deps = setup();
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    await updateReward(deps, { guardianId: "resp-ana", rewardId: "rec-filme", cost: 20 });
    await archiveReward(deps, { guardianId: "resp-ana", rewardId: "rec-filme" });
    await decideRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id, approve: true });
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 2, reserved: 0, available: 2 });
  });
});

describe("G8 · Cenário E: duas trocas em sequência", () => {
  // Theo com 55 peças, já contando a "Lição de casa" (5 peças, Estudos) que Caio aprovou às 17:58 como "Fez sozinho"
  const licao = { ...tarefasDemo[0]!, id: "tarefa-licao", seriesId: "tarefa-licao", childId: theo.id, title: "Lição de casa", skill: "estudos" as const, pieces: 5 };
  const licaoDeQuinta: TaskOccurrence = {
    id: "licao-quinta", taskId: licao.id, childId: theo.id, date: "2026-12-03", status: "aguardando", helpRequested: false,
    stepIndex: 3, elapsedSeconds: 0, xp: 0, approvalSeq: 0, title: licao.title, skill: "estudos", pieces: 5,
  };
  async function deps() {
    const d = setup([saldo(theo.id, 50)], { families: [familiaSouza], tasks: [licao], occurrences: [...ocorrenciasDemo, licaoDeQuinta] });
    d.setNow(as(17, 58));
    await approveCompletion(d, { guardianId: "resp-caio", completionId: licaoDeQuinta.id, autonomy: "sozinho" });
    d.setNow(quinta);
    return d;
  }
  const estudos = async (d: Awaited<ReturnType<typeof deps>>) => (await getSkillXp(d, { childId: theo.id })).estudos;

  it("Cenário E: a segunda troca sem saldo recebe saldo_insuficiente, sem débito", async () => {
    const d = await deps();
    expect(await estudos(d)).toBe(65);
    const filme = await requestRedemption(d, { childId: theo.id, rewardId: "rec-filme" });
    expect(await getBalance(d, { childId: theo.id })).toEqual({ pieces: 55, reserved: 10, available: 45 });
    expect(d.notifications).toContainEqual({ type: "troca", payload: expect.objectContaining({ redemptionId: filme.id }) });
    expect(await d.alerts.list(familiaSouza.id)).toContainEqual(expect.objectContaining({ kind: "troca", refId: filme.id, childId: theo.id }));

    d.setNow(as(18, 1));
    const erro = await codigo(requestRedemption(d, { childId: theo.id, rewardId: "rec-parque" }));
    expect(erro).toMatchObject({ code: "saldo_insuficiente", message: "Faltam 5 peças", details: { missing: 5 } });
    expect(await d.redemptions.listByChild(theo.id)).toEqual([filme]);

    // Ana percebe que a lição foi feita com ajuda: desfaz e aprova de novo
    d.setNow(as(18, 3));
    await undoApproval(d, { guardianId: "resp-ana", completionId: licaoDeQuinta.id });
    expect(await getBalance(d, { childId: theo.id })).toEqual({ pieces: 50, reserved: 10, available: 40 });
    expect(await estudos(d)).toBe(40);
    d.setNow(as(18, 4));
    await approveCompletion(d, { guardianId: "resp-ana", completionId: licaoDeQuinta.id, autonomy: "com_ajuda" });
    expect(await getBalance(d, { childId: theo.id })).toEqual({ pieces: 55, reserved: 10, available: 45 });
    expect(await estudos(d)).toBe(46);

    d.setNow(as(18, 5));
    await decideRedemption(d, { guardianId: "resp-caio", redemptionId: filme.id, approve: true, scheduledFor: "2026-12-04" });
    expect(await getBalance(d, { childId: theo.id })).toEqual({ pieces: 45, reserved: 0, available: 45 });

    d.setNow(as(21, 0, 4));
    expect((await completeRedemption(d, { guardianId: "resp-caio", redemptionId: filme.id })).status).toBe("realizada");
    expect(await listAchievements(d, { childId: theo.id })).toEqual([]); // o filme não vira selo
  });

  it("pedir de novo devolve o mesmo pedido", async () => {
    const d = await deps();
    const primeiro = await requestRedemption(d, { childId: theo.id, rewardId: "rec-filme" });
    expect(await requestRedemption(d, { childId: theo.id, rewardId: "rec-filme" })).toEqual(primeiro);
    expect(await getBalance(d, { childId: theo.id })).toEqual({ pieces: 55, reserved: 10, available: 45 });
  });
});

describe("G9 · Dois responsáveis decidem a mesma troca", () => {
  it("aprovar a mesma troca duas vezes debita uma vez", async () => {
    const deps = setup([saldo(lia.id, 40)]);
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-cozinhar" });
    deps.setNow(as(18, 2));
    await decideRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id, approve: true });

    const caioAprova = await codigo(decideRedemption(deps, { guardianId: "resp-caio", redemptionId: pedido.id, approve: true }));
    const caioRecusa = await codigo(decideRedemption(deps, { guardianId: "resp-caio", redemptionId: pedido.id, approve: false }));
    for (const erro of [caioAprova, caioRecusa]) {
      expect(erro).toMatchObject({ code: "status_invalido", details: { status: "combinada", by: "resp-ana", at: as(18, 2) } });
    }
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 5, reserved: 0, available: 5 });
  });

  it("realizar dá o selo para as crianças da família", async () => {
    const deps = setup([saldo(lia.id, 40)]);
    const pedido = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-cozinhar" });
    await decideRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id, approve: true });
    deps.setNow(as(11, 0, 5));
    await completeRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id });
    await completeRedemption(deps, { guardianId: "resp-ana", redemptionId: pedido.id });

    for (const crianca of [lia, theo]) {
      const conquistas = await listAchievements(deps, { childId: crianca.id });
      expect(conquistas).toEqual([{ childId: crianca.id, key: "selo:rec-cozinhar", earnedAt: as(11, 0, 5) }]);
    }
  });
});

describe("extrato", () => {
  it("mostra tarefas, reservas e trocas no período, com o saldo depois de cada linha", async () => {
    const deps = setup();
    const filme = await requestRedemption(deps, { childId: lia.id, rewardId: "rec-filme" });
    deps.setNow(as(18, 10));
    const filmeTheo = await requestRedemption(deps, { childId: theo.id, rewardId: "rec-filme" });
    await decideRedemption(deps, { guardianId: "resp-ana", redemptionId: filme.id, approve: true });

    const semanaLia = await getStatement(deps, { childId: lia.id, from: "2026-11-30", to: "2026-12-06" });
    expect(semanaLia).toEqual([{ kind: "troca", amount: -10, refId: filme.id, at: as(18, 10), by: "resp-ana", balanceAfter: 2 }]);

    const semanaTheo = await getStatement(deps, { childId: theo.id, from: "2026-11-30", to: "2026-12-06" });
    expect(semanaTheo).toEqual([{ kind: "reserva", amount: -10, refId: filmeTheo.id, at: as(18, 10), by: theo.id, balanceAfter: 30 }]);

    const novembroLia = await getStatement(deps, { childId: lia.id, from: "2026-11-01", to: "2026-11-30" });
    expect(novembroLia.map((l) => [l.kind, l.amount, l.balanceAfter])).toEqual([
      ["tarefa", 3, 3],
      ["tarefa", 3, 6],
      ["tarefa", 3, 9],
      ["tarefa", 3, 12],
    ]);
  });

  it("o período segue o fuso da família, não o do servidor", async () => {
    // 23h30 de domingo em São Paulo já é segunda-feira em UTC
    const domingoANoite = new Date("2026-12-07T02:30:00Z");
    const deps = setup([{ ...saldo(lia.id, 4), createdAt: domingoANoite }]);
    const domingo = { childId: lia.id, from: "2026-12-06", to: "2026-12-06", timezone: "America/Sao_Paulo" };
    expect(await getStatement(deps, domingo)).toHaveLength(1);
    expect(await getStatement(deps, { ...domingo, timezone: "UTC" })).toHaveLength(0);
  });
});

describe("experiências", () => {
  it("cria com título de até 60 caracteres e custo de 1 a 500", async () => {
    const deps = setup();
    const kit = await createReward(deps, { guardianId: "resp-ana", title: "  Montar um kit de robótica juntos ", icon: "robo", cost: 120, familySeal: true });
    expect(kit).toMatchObject({ familyId: lia.familyId, title: "Montar um kit de robótica juntos", cost: 120, familySeal: true });
    expect(await deps.rewards.findById(kit.id)).toEqual(kit);
  });

  it("recusa campos inválidos com dados_invalidos", async () => {
    const deps = setup();
    const base = { guardianId: "resp-ana", icon: "robo", familySeal: false };
    const longo = await codigo(createReward(deps, { ...base, title: "x".repeat(61), cost: 10 }));
    expect(longo).toMatchObject({ code: "dados_invalidos", details: { fields: { title: "Use de 1 a 60 caracteres" } } });
    for (const cost of [0, 501, 2.5]) {
      expect(await codigo(createReward(deps, { ...base, title: "Sorvete", cost }))).toMatchObject({
        code: "dados_invalidos",
        details: { fields: { cost: "Use de 1 a 500 peças" } },
      });
    }
    expect((await codigo(updateReward(deps, { guardianId: "resp-ana", rewardId: "rec-filme", title: "   " }))).code).toBe("dados_invalidos");
  });

  it("só a família da experiência edita e arquiva", async () => {
    const deps = setup();
    expect((await codigo(archiveReward(deps, { guardianId: outraFamilia.id, rewardId: "rec-filme" }))).code).toBe("fora_da_familia");
    const arquivada = await archiveReward(deps, { guardianId: "resp-caio", rewardId: "rec-filme" });
    expect(arquivada.archivedAt).toEqual(quinta);
    deps.setNow(as(19, 0));
    expect(await archiveReward(deps, { guardianId: "resp-ana", rewardId: "rec-filme" })).toEqual(arquivada);
  });
});
