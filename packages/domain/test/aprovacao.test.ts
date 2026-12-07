import { describe, expect, it } from "vitest";
import {
  advanceStep,
  approveCompletion,
  approveInBatch,
  correctAutonomy,
  getBalance,
  getSkillXp,
  getStatement,
  levelProgress,
  listAchievements,
  pieceLevel,
  reachedLevel,
  requestHelp,
  requestRedemption,
  decideRedemption,
  resumeTask,
  startTask,
  submitTask,
  undoApproval,
  DomainError,
  type Autonomy,
  type LedgerEntry,
  type TaskOccurrence,
} from "../src";
import { createInMemoryDeps, familiaSouza, lancamentosDemo, lia, ocorrenciasDemo, recompensasDemo, responsaveis, tarefasDemo, theo, type InMemorySeed } from "../src/testing";

// Quinta-feira, 3 de dezembro de 2026, 18h (gamificacao.md, seção 18)
const as = (hora: number, minuto: number, dia = 3) => new Date(2026, 11, dia, hora, minuto);
const quinta = as(18, 0);
const SEMANA = "crianca-lia:2026-11-30";

const licao = { ...tarefasDemo[0]!, id: "tarefa-licao", seriesId: "tarefa-licao", childId: theo.id, title: "Lição de casa", icon: "livro", skill: "estudos" as const, pieces: 5 };
const tarefas = [...tarefasDemo, licao];

/** Ocorrência aguardando confirmação, com as etapas feitas. */
function ocorrencia(taskId: string, date: string, extra: Partial<TaskOccurrence> = {}): TaskOccurrence {
  const task = tarefas.find((t) => t.id === taskId)!;
  return {
    id: `${taskId}:${date}`, taskId, childId: task.childId, date, status: "aguardando", helpRequested: false,
    stepIndex: task.steps.length, elapsedSeconds: 0, xp: 0, approvalSeq: 0,
    title: task.title, skill: task.skill, pieces: task.pieces, ...extra,
  };
}

/** Ocorrência já feita ("Fez sozinho", aprovada por Ana às 19h30 do dia), com o lançamento dela. */
function feita(taskId: string, date: string, autonomy: Autonomy = "sozinho"): [TaskOccurrence, LedgerEntry] {
  const [y, m, d] = date.split("-").map(Number);
  const at = new Date(y!, m! - 1, d!, 19, 30);
  const xp = { sozinho: 25, com_lembrete: 12, com_ajuda: 6 }[autonomy];
  const o = ocorrencia(taskId, date, { status: "feita", autonomy, xp, approvalSeq: 1, approvedBy: "resp-ana", approvedAt: at });
  return [o, { id: `lanc-${o.id}`, childId: o.childId, kind: "tarefa", amount: o.pieces, refId: o.id, seq: 1, createdBy: "resp-ana", createdAt: at }];
}

function setup(ledger: LedgerEntry[] = lancamentosDemo, occurrences: TaskOccurrence[] = [], extra: InMemorySeed = {}) {
  return createInMemoryDeps({
    families: [familiaSouza],
    children: [lia, theo],
    guardians: responsaveis,
    tasks: tarefas,
    rewards: recompensasDemo,
    ledger,
    occurrences: [...ocorrenciasDemo, ...occurrences],
    now: quinta,
    ...extra,
  });
}
type Deps = ReturnType<typeof setup>;

const pecas = async (d: Deps, childId = lia.id) => (await getBalance(d, { childId })).pieces;
const pontos = async (d: Deps, childId = lia.id) => getSkillXp(d, { childId });
const conquistas = async (d: Deps, childId = lia.id) => (await listAchievements(d, { childId })).map((a) => a.key);
const bonus = async (d: Deps) =>
  (await d.ledger.listByChild(lia.id)).filter((e) => e.refId === SEMANA).map(({ kind, amount, seq, createdBy }) => ({ kind, amount, seq, createdBy }));

async function codigo(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (error instanceof DomainError) return { code: error.code, details: error.details };
    throw error;
  }
  throw new Error("esperava um DomainError");
}

/** A criança faz a escova pelo app (confirmação automática), pedindo ajuda ou não. */
async function escovar(d: Deps, date: string, ajuda = false) {
  const input = { childId: lia.id, taskId: "tarefa-dentes", date };
  await startTask(d, input);
  await advanceStep(d, { ...input, expectedStep: 0 });
  if (ajuda) {
    await requestHelp(d, input);
    await resumeTask(d, input);
  }
  await advanceStep(d, { ...input, expectedStep: 1 });
  await advanceStep(d, { ...input, expectedStep: 2 });
  return submitTask(d, input);
}

describe("G1 · A aprovação credita peças e pontos", () => {
  const mochila = ocorrencia("tarefa-mochila", "2026-12-03");

  it("'Fez sozinho': +3 peças, Organização 115, Hélice no Nv 2 e a Patente Nº 001", async () => {
    const d = setup(lancamentosDemo, [mochila]);
    const aprovada = await approveCompletion(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "sozinho" });

    expect(aprovada).toMatchObject({ status: "feita", autonomy: "sozinho", xp: 25, approvalSeq: 1, approvedBy: "resp-ana", approvedAt: quinta });
    expect(await getBalance(d, { childId: lia.id })).toEqual({ pieces: 15, reserved: 0, available: 15 });
    const xp = (await pontos(d)).organizacao;
    expect(xp).toBe(115);
    expect(levelProgress(xp, pieceLevel(xp))).toEqual({ current: 15, goal: 100 });
    expect(await listAchievements(d, { childId: lia.id })).toEqual([{ childId: lia.id, key: "nivel:organizacao:2", earnedAt: quinta }]);
    expect(await getStatement(d, { childId: lia.id, from: "2026-12-03", to: "2026-12-03" })).toEqual([
      { kind: "tarefa", amount: 3, refId: mochila.id, at: quinta, by: "resp-ana", balanceAfter: 15 },
    ]);
  });

  it("as peças são as mesmas em qualquer autonomia: 'Com ajuda' dá 3 peças, Organização 96 e nenhuma patente", async () => {
    const d = setup(lancamentosDemo, [mochila]);
    await approveCompletion(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "com_ajuda" });
    expect(await pecas(d)).toBe(15);
    expect((await pontos(d)).organizacao).toBe(96);
    expect(await conquistas(d)).toEqual([]);
  });

  it("autonomia fora da lista devolve dados_invalidos", async () => {
    const d = setup(lancamentosDemo, [mochila]);
    const erro = await codigo(approveCompletion(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "talvez" as Autonomy }));
    expect(erro).toMatchObject({ code: "dados_invalidos" });
  });
});

describe("G3 · Confirmação automática e pedido de ajuda", () => {
  it("pedir ajuda vale as mesmas peças e dá o Adesivo estrela na primeira vez", async () => {
    const d = setup();
    const naQuinta = await escovar(d, "2026-12-03");
    expect(naQuinta).toMatchObject({ status: "feita", autonomy: "sozinho", xp: 25, approvalSeq: 1 });
    expect(naQuinta.approvedBy).toBeUndefined();
    expect(await pecas(d)).toBe(13);
    expect((await pontos(d)).autocuidado).toBe(25);
    const [linha] = await getStatement(d, { childId: lia.id, from: "2026-12-03", to: "2026-12-03" });
    expect(linha).toMatchObject({ kind: "tarefa", amount: 1 });
    expect(linha?.by).toBeUndefined(); // automática: sem responsável

    d.setNow(as(7, 10, 4));
    const naSexta = await escovar(d, "2026-12-04", true);
    expect(naSexta).toMatchObject({ status: "feita", autonomy: "com_ajuda", xp: 6 });
    expect(await pecas(d)).toBe(14);
    expect((await pontos(d)).autocuidado).toBe(31);
    expect(await conquistas(d)).toEqual(["rara:adesivo_estrela"]);

    for (const o of [naQuinta, naSexta]) {
      const erro = await codigo(undoApproval(d, { guardianId: "resp-ana", completionId: o.id }));
      expect(erro).toEqual({ code: "acao_nao_permitida", details: { reason: "confirmacao_automatica" } });
    }
  });
});

describe("G4 · Desfazer em até 10 minutos", () => {
  const mochila = ocorrencia("tarefa-mochila", "2026-12-03");
  async function aprovadaAs18h() {
    const d = setup(lancamentosDemo, [mochila]);
    await approveCompletion(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "sozinho" });
    return d;
  }

  it("desfazer em até 10 minutos devolve à fila e estorna; desfazer não tira conquista", async () => {
    const d = await aprovadaAs18h();
    d.setNow(as(18, 7));
    const desfeita = await undoApproval(d, { guardianId: "resp-ana", completionId: mochila.id });
    expect(desfeita).toMatchObject({ status: "aguardando", xp: 0, approvalSeq: 1 });
    expect(desfeita.approvedBy).toBeUndefined();
    expect(desfeita.autonomy).toBeUndefined();
    expect(await pecas(d)).toBe(12);
    expect((await pontos(d)).organizacao).toBe(90);
    // A Hélice continua Montado e a patente fica; a barra mostra 0/100
    expect(await conquistas(d)).toEqual(["nivel:organizacao:2"]);
    expect(levelProgress(90, reachedLevel("organizacao", await conquistas(d)))).toEqual({ current: 0, goal: 100 });

    d.setNow(as(18, 30));
    await approveCompletion(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "com_lembrete" });
    expect(await pecas(d)).toBe(15);
    expect((await pontos(d)).organizacao).toBe(102);
    expect(await conquistas(d)).toEqual(["nivel:organizacao:2"]); // nenhuma patente nova
    expect(levelProgress(102, 2)).toEqual({ current: 2, goal: 100 });
    // A nova aprovação gera lançamentos novos: a chave leva o número da aprovação
    expect((await d.ledger.listByChild(lia.id)).filter((e) => e.refId === mochila.id).map((e) => [e.kind, e.amount, e.seq])).toEqual([
      ["tarefa", 3, 1],
      ["estorno", -3, 1],
      ["tarefa", 3, 2],
    ]);

    d.setNow(as(18, 41));
    expect(await codigo(undoApproval(d, { guardianId: "resp-ana", completionId: mochila.id }))).toEqual({ code: "acao_nao_permitida", details: { reason: "prazo" } });
  });

  it("depois de 10 minutos, desfazer devolve acao_nao_permitida, e corrigir autonomia continua disponível", async () => {
    const d = await aprovadaAs18h();
    d.setNow(as(18, 10));
    expect(await codigo(undoApproval(d, { guardianId: "resp-ana", completionId: mochila.id }))).toMatchObject({ code: "acao_nao_permitida" });
    expect(await correctAutonomy(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "com_ajuda" })).toMatchObject({ status: "feita", autonomy: "com_ajuda" });
  });

  it("dois toques em Desfazer estornam uma vez; outro responsável recebe status_invalido", async () => {
    const d = await aprovadaAs18h();
    d.setNow(as(18, 7));
    const primeira = await undoApproval(d, { guardianId: "resp-ana", completionId: mochila.id });
    expect(await undoApproval(d, { guardianId: "resp-ana", completionId: mochila.id })).toEqual(primeira);
    expect(await codigo(undoApproval(d, { guardianId: "resp-caio", completionId: mochila.id }))).toEqual({
      code: "status_invalido",
      details: { status: "aguardando", by: "resp-ana", at: as(18, 7) },
    });
    expect(await pecas(d)).toBe(12);
  });
});

describe("G5 · Desfazer com as peças reservadas", () => {
  it("desfazer não deixa o saldo disponível negativo", async () => {
    const mochila = ocorrencia("tarefa-mochila", "2026-12-03");
    const sete: LedgerEntry = { id: "saldo-lia", childId: lia.id, kind: "tarefa", amount: 7, refId: "passada", seq: 1, createdAt: as(19, 0, 20) };
    const d = setup([sete], [mochila]);
    await approveCompletion(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "sozinho" });
    d.setNow(as(18, 2));
    const pedido = await requestRedemption(d, { childId: lia.id, rewardId: "rec-filme" });
    expect(await getBalance(d, { childId: lia.id })).toEqual({ pieces: 10, reserved: 10, available: 0 });

    d.setNow(as(18, 5));
    expect(await codigo(undoApproval(d, { guardianId: "resp-ana", completionId: mochila.id }))).toEqual({ code: "acao_nao_permitida", details: { reason: "pecas_reservadas" } });
    expect((await d.occurrences.findById(mochila.id))?.status).toBe("feita");
    expect(await getBalance(d, { childId: lia.id })).toEqual({ pieces: 10, reserved: 10, available: 0 });

    d.setNow(as(18, 6));
    await decideRedemption(d, { guardianId: "resp-ana", redemptionId: pedido.id, approve: false });
    expect(await getBalance(d, { childId: lia.id })).toEqual({ pieces: 10, reserved: 0, available: 10 });

    d.setNow(as(18, 8));
    await undoApproval(d, { guardianId: "resp-ana", completionId: mochila.id });
    expect(await getBalance(d, { childId: lia.id })).toEqual({ pieces: 7, reserved: 0, available: 7 });
  });
});

describe("G6 · Corrigir autonomia não diminui a evolução", () => {
  it("corrigir autonomia não diminui a evolução, e corrigir de novo não soma duas vezes", async () => {
    const [quarta, lancamento] = feita("tarefa-mochila", "2026-12-02", "com_ajuda");
    const d = setup([...lancamentosDemo, lancamento], [quarta]);
    expect((await pontos(d)).organizacao).toBe(96);
    expect(await pecas(d)).toBe(15);

    await correctAutonomy(d, { guardianId: "resp-caio", completionId: quarta.id, autonomy: "sozinho" });
    expect((await pontos(d)).organizacao).toBe(115);
    expect(await conquistas(d)).toEqual(["nivel:organizacao:2"]);

    const comAjuda = await correctAutonomy(d, { guardianId: "resp-ana", completionId: quarta.id, autonomy: "com_ajuda" });
    expect(comAjuda).toMatchObject({ autonomy: "com_ajuda", xp: 25 }); // o indicador conta "com ajuda"; os pontos ficam
    expect((await pontos(d)).organizacao).toBe(115);

    await correctAutonomy(d, { guardianId: "resp-ana", completionId: quarta.id, autonomy: "sozinho" });
    expect((await pontos(d)).organizacao).toBe(115);
    expect(await pecas(d)).toBe(15); // as peças não mudam em nenhuma correção
    expect(await conquistas(d)).toEqual(["nivel:organizacao:2"]);
  });

  it("só depois de Feito", async () => {
    const mochila = ocorrencia("tarefa-mochila", "2026-12-03");
    const d = setup(lancamentosDemo, [mochila]);
    expect(await codigo(correctAutonomy(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "sozinho" }))).toMatchObject({ code: "status_invalido" });
  });
});

describe("G7 · Bônus de constância no extrato", () => {
  // Segunda a quinta com a mochila feita: 4 dias. A mochila de sexta aguarda.
  const pares = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03"].map((date) => feita("tarefa-mochila", date));
  const semana = pares.map(([o]) => o);
  const lancamentos = pares.map(([, l]) => l);
  const sexta = ocorrencia("tarefa-mochila", "2026-12-04");
  const comSemana = (extra: InMemorySeed = {}) => setup([...lancamentosDemo, ...lancamentos], [...semana, sexta], { now: as(20, 0, 4), ...extra });

  it("a aprovação do 5º dia dá o bônus do TaskBot, e o sábado não dá outro (um bônus por semana)", async () => {
    const d = comSemana();
    await approveCompletion(d, { guardianId: "resp-ana", completionId: sexta.id, autonomy: "sozinho" });
    expect(await bonus(d)).toEqual([{ kind: "bonus", amount: 5, seq: 1, createdBy: undefined }]);
    expect(await pecas(d)).toBe(12 + 4 * 3 + 3 + 5);

    d.setNow(as(8, 0, 5));
    await escovar(d, "2026-12-05");
    expect(await bonus(d)).toHaveLength(1);
  });

  it("desfazer recalcula o bônus: saem os estornos de 3 e de 5; aprovar de novo dá o bônus outra vez", async () => {
    const d = comSemana();
    await approveCompletion(d, { guardianId: "resp-ana", completionId: sexta.id, autonomy: "sozinho" });
    const antes = await pecas(d);
    d.setNow(as(20, 5, 4));
    await undoApproval(d, { guardianId: "resp-ana", completionId: sexta.id });
    expect(await pecas(d)).toBe(antes - 3 - 5);
    expect(await bonus(d)).toEqual([
      { kind: "bonus", amount: 5, seq: 1, createdBy: undefined },
      { kind: "estorno", amount: -5, seq: 1, createdBy: "resp-ana" },
    ]);

    d.setNow(as(20, 6, 4));
    await approveCompletion(d, { guardianId: "resp-ana", completionId: sexta.id, autonomy: "sozinho" });
    expect(await pecas(d)).toBe(antes);
    expect((await bonus(d)).at(-1)).toEqual({ kind: "bonus", amount: 5, seq: 2, createdBy: undefined });
  });

  it("a escova de sexta traz o bônus de manhã; desfazer a mochila tira só as 3 peças dela", async () => {
    const d = comSemana({ now: as(7, 10, 4) });
    await escovar(d, "2026-12-04");
    expect(await bonus(d)).toEqual([{ kind: "bonus", amount: 5, seq: 1, createdBy: undefined }]);

    d.setNow(as(20, 0, 4));
    await approveCompletion(d, { guardianId: "resp-ana", completionId: sexta.id, autonomy: "sozinho" });
    d.setNow(as(20, 5, 4));
    const antes = await pecas(d);
    await undoApproval(d, { guardianId: "resp-ana", completionId: sexta.id });
    expect(await pecas(d)).toBe(antes - 3);
    expect(await bonus(d)).toHaveLength(1);
  });

  it("vale a data da ocorrência, e não a da aprovação: a sexta aprovada na segunda dá o bônus da semana de 30/11", async () => {
    const d = comSemana({ now: as(8, 0, 7) });
    await approveCompletion(d, { guardianId: "resp-ana", completionId: sexta.id, autonomy: "sozinho" });
    expect(await bonus(d)).toEqual([{ kind: "bonus", amount: 5, seq: 1, createdBy: undefined }]);
  });

  it("a ocorrência adiada conta na semana da nova data", async () => {
    // A mochila de sexta, 27/11, foi adiada para sábado, 05/12: com ela, a semana de 30/11 chega a 5 dias
    const adiada = ocorrencia("tarefa-mochila", "2026-11-27");
    const d = setup([...lancamentosDemo, ...lancamentos], [...semana, adiada], {
      now: as(20, 0, 5),
      exceptions: [{ familyId: familiaSouza.id, childId: lia.id, createdBy: "resp-ana", taskId: "tarefa-mochila", date: "2026-11-27", kind: "adiada", postponedTo: "2026-12-05" }],
    });
    await approveCompletion(d, { guardianId: "resp-ana", completionId: adiada.id, autonomy: "sozinho" });
    expect(await bonus(d)).toHaveLength(1);
  });
});

describe("aprovação em lote", () => {
  it("aprova as que aguardam, com 'Com ajuda' onde a criança pediu, e devolve à parte as já decididas", async () => {
    const quintaMochila = ocorrencia("tarefa-mochila", "2026-12-03");
    const quartaMochila = ocorrencia("tarefa-mochila", "2026-12-02", { helpRequested: true });
    const d = setup(lancamentosDemo, [quintaMochila, quartaMochila]);
    await approveCompletion(d, { guardianId: "resp-caio", completionId: quintaMochila.id, autonomy: "sozinho" });

    d.setNow(as(18, 1));
    const lote = await approveInBatch(d, { guardianId: "resp-ana", completionIds: [quintaMochila.id, quartaMochila.id], autonomy: "sozinho" });
    expect(lote.approved.map((o) => [o.id, o.autonomy, o.approvedBy])).toEqual([[quartaMochila.id, "com_ajuda", "resp-ana"]]);
    expect(lote.alreadyDecided).toEqual([{ occurrenceId: quintaMochila.id, details: { status: "feita", by: "resp-caio", at: quinta } }]);
    expect(await pecas(d)).toBe(12 + 3 + 3);
  });

  it("um item de outra família desfaz o lote inteiro", async () => {
    const daLia = ocorrencia("tarefa-mochila", "2026-12-03");
    const outra = { ...ocorrencia("tarefa-licao", "2026-12-03"), id: "de-outra-familia", childId: "crianca-outra" };
    const d = setup(lancamentosDemo, [daLia, outra], { children: [lia, theo, { ...theo, id: "crianca-outra", familyId: "fam-outra" }] });
    const erro = await codigo(approveInBatch(d, { guardianId: "resp-ana", completionIds: [daLia.id, outra.id], autonomy: "sozinho" }));
    expect(erro).toMatchObject({ code: "fora_da_familia" });
    expect((await d.occurrences.findById(daLia.id))?.status).toBe("aguardando");
    expect(await pecas(d)).toBe(12);
  });
});
