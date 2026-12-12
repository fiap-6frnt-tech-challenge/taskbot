import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, type TaskOccurrence } from "@taskbot/domain";
import {
  aguardando, convidar, darPecas, hoje, limpar, novaCrianca, novaExperiencia, novaFamilia, novaTarefa, numero, servico, vencedor,
  type Crianca, type Responsavel,
} from "./apoio";

let ana: Responsavel;
let caio: Responsavel;
let bia: Responsavel;
let lia: Crianca;
let bento: Crianca;

beforeAll(async () => {
  [ana, bia] = await Promise.all([novaFamilia("Ana"), novaFamilia("Bia")]);
  [caio, lia, bento] = await Promise.all([convidar(ana, "Caio"), novaCrianca(ana, "Lia"), novaCrianca(bia, "Bento")]);
});
afterAll(limpar);

const lancamentos = (ref: string, kind: string) => numero(servico`select count(*) from public.piece_ledger where ref_id = ${ref} and kind = ${kind}`);
const disponivel = (child: string) => numero(servico`select available from public.child_balances where child_id = ${child}`);
const aprovar = (r: Responsavel, occurrenceId: string) => r.deps.approvals.approve({ guardianId: r.id, occurrenceId, autonomy: "sozinho" });

async function feitaNoDia(responsavel: Responsavel, crianca: Crianca, date: string, skill: "organizacao" | "casa" = "organizacao") {
  const tarefa = await novaTarefa(responsavel, crianca.id, { skill });
  await servico`
    insert into public.task_completions (family_id, task_id, child_id, date, status, autonomy, xp, approval_seq)
    values (${responsavel.familyId}, ${tarefa.id}, ${crianca.id}, ${date}, 'feita', 'sozinho', 25, 1)`;
}

describe("aprovação", () => {
  it("C02 · Ana e Caio aprovam juntos: um lançamento e um crédito de pontos; o segundo recebe status_invalido com por e em", async () => {
    const { ocorrencia } = await aguardando(ana, lia, { pieces: 3 });
    const { valor, erro } = vencedor(await Promise.allSettled([aprovar(ana, ocorrencia), aprovar(caio, ocorrencia)]));
    const quem = valor.approvedBy === ana.id ? "Ana" : "Caio";
    expect(erro).toMatchObject({ code: "status_invalido", details: { por: quem, em: expect.any(String), estado: "feita" } });
    expect(await lancamentos(ocorrencia, "tarefa")).toBe(1);
    expect(await numero(servico`select xp from public.task_completions where id = ${ocorrencia}`)).toBe(25);
  });

  it("C04 · aprovar e Revisar juntos ao mesmo tempo: vale um, e o outro recebe status_invalido", async () => {
    const { ocorrencia } = await aguardando(ana, lia);
    const resultados = await Promise.allSettled<TaskOccurrence>([aprovar(ana, ocorrencia), caio.deps.execution.review(ocorrencia)]);
    const { valor, erro } = vencedor(resultados);
    expect(erro).toMatchObject({ code: "status_invalido" });
    expect(["feita", "em_revisao"]).toContain(valor.status);
    expect(await ana.deps.occurrences.findById(ocorrencia)).toMatchObject({ status: valor.status });
    expect(await lancamentos(ocorrencia, "tarefa")).toBe(valor.status === "feita" ? 1 : 0);
  });

  it("C05 · lote com um item já aprovado por Caio: os outros são aprovados, e ele volta em ja_decididas", async () => {
    const [um, dois, tres] = [await aguardando(ana, lia), await aguardando(ana, lia), await aguardando(ana, lia)].map((a) => a.ocorrencia);
    await caio.deps.approvals.approve({ guardianId: caio.id, occurrenceId: dois!, autonomy: "com_lembrete" });
    const lote = await ana.deps.approvals.approveInBatch({ guardianId: ana.id, occurrenceIds: [um!, dois!, tres!], autonomy: "sozinho" });
    expect(lote.approved.map((o) => o.id).sort()).toEqual([um, tres].sort());
    expect(lote.alreadyDecided).toEqual([{ occurrenceId: dois, details: { por: "Caio", em: expect.any(String), estado: "feita" } }]);
    expect(await lancamentos(dois!, "tarefa")).toBe(1);
  });

  it("C05 · um item de outra família no lote desfaz o lote inteiro", async () => {
    const { ocorrencia: daLia } = await aguardando(ana, lia);
    const { ocorrencia: doBento } = await aguardando(bia, bento);
    await expect(ana.deps.approvals.approveInBatch({ guardianId: ana.id, occurrenceIds: [daLia, doBento], autonomy: "sozinho" }))
      .rejects.toMatchObject({ code: "fora_da_familia" });
    expect(await ana.deps.occurrences.findById(daLia)).toMatchObject({ status: "aguardando" });
    expect(await lancamentos(daLia, "tarefa")).toBe(0);
  });

  it("C06 · duas aprovações em paralelo que completam o 5º dia da semana: um bônus", async () => {
    const nina = await novaCrianca(ana, "Nina");
    const dia = hoje();
    const segunda = addDays(dia, -((new Date(`${dia}T12:00:00Z`).getUTCDay() + 6) % 7));
    const outrosDias = Array.from({ length: 7 }, (_, i) => addDays(segunda, i)).filter((d) => d !== dia).slice(0, 4);
    for (const d of outrosDias) await feitaNoDia(ana, nina, d);
    const [um, dois] = [await aguardando(ana, nina), await aguardando(ana, nina)];
    await Promise.all([aprovar(ana, um.ocorrencia), aprovar(caio, dois.ocorrencia)]);
    expect(await numero(servico`select count(*) from public.piece_ledger where child_id = ${nina.id} and kind = 'bonus'`)).toBe(1);
  });

  it("C06 · duas aprovações em paralelo que passam dos 100 pontos: uma conquista", async () => {
    const rui = await novaCrianca(ana, "Rui");
    for (const semanas of [3, 4, 5]) await feitaNoDia(ana, rui, addDays(hoje(), -7 * semanas), "casa");
    const [um, dois] = [await aguardando(ana, rui, { skill: "casa" }), await aguardando(ana, rui, { skill: "casa" })];
    await Promise.all([aprovar(ana, um.ocorrencia), aprovar(caio, dois.ocorrencia)]);
    expect(await numero(servico`select count(*) from public.achievements where child_id = ${rui.id} and key = 'nivel:casa:2'`)).toBe(1);
  });
});

describe("trocas", () => {
  it("C09 · pedir a mesma troca duas vezes em paralelo: um pedido", async () => {
    const sol = await novaCrianca(ana, "Sol");
    await darPecas(ana, sol, 5);
    const experiencia = await novaExperiencia(ana, 3);
    const pedir = () => sol.deps.redemptionCommands.request({ childId: sol.id, rewardId: experiencia.id });
    const [um, outro] = await Promise.all([pedir(), pedir()]);
    expect(outro.id).toBe(um.id);
    expect(await numero(servico`select count(*) from public.redemptions where child_id = ${sol.id}`)).toBe(1);
    expect(await disponivel(sol.id)).toBe(2);
  });

  it("C10 · Cenário E: duas trocas em paralelo que somam mais que o saldo; uma entra, a outra recebe saldo_insuficiente", async () => {
    const duda = await novaCrianca(ana, "Duda");
    await darPecas(ana, duda, 5);
    const [cinema, parque] = await Promise.all([novaExperiencia(ana, 4), novaExperiencia(ana, 3)]);
    const pedidos = [cinema, parque].map((e) => duda.deps.redemptionCommands.request({ childId: duda.id, rewardId: e.id }));
    const { erro } = vencedor(await Promise.allSettled(pedidos));
    expect(erro).toMatchObject({ code: "saldo_insuficiente" });
    expect(await numero(servico`select count(*) from public.redemptions where child_id = ${duda.id}`)).toBe(1);
    expect(await disponivel(duda.id)).toBeGreaterThanOrEqual(0);
  });

  it("C11 · Ana e Caio aprovam a mesma troca em paralelo: um débito", async () => {
    const gil = await novaCrianca(ana, "Gil");
    await darPecas(ana, gil, 3);
    const pedido = await gil.deps.redemptionCommands.request({ childId: gil.id, rewardId: (await novaExperiencia(ana, 3)).id });
    const decisoes = [ana, caio].map((r) => r.deps.redemptionCommands.decide({ guardianId: r.id, redemptionId: pedido.id, approve: true }));
    const { erro } = vencedor(await Promise.allSettled(decisoes));
    expect(erro).toMatchObject({ code: "status_invalido" });
    expect(await lancamentos(pedido.id, "troca")).toBe(1);
    expect(await disponivel(gil.id)).toBe(0);
  });

  it("C11 · aprovar e recusar ao mesmo tempo: vale um", async () => {
    const bel = await novaCrianca(ana, "Bel");
    await darPecas(ana, bel, 3);
    const pedido = await bel.deps.redemptionCommands.request({ childId: bel.id, rewardId: (await novaExperiencia(ana, 3)).id });
    const { valor, erro } = vencedor(await Promise.allSettled([
      ana.deps.redemptionCommands.decide({ guardianId: ana.id, redemptionId: pedido.id, approve: true }),
      caio.deps.redemptionCommands.decide({ guardianId: caio.id, redemptionId: pedido.id, approve: false }),
    ]));
    expect(erro).toMatchObject({ code: "status_invalido" });
    expect(await bel.deps.redemptions.findById(pedido.id)).toMatchObject({ status: valor.status });
    expect(await lancamentos(pedido.id, "troca")).toBe(valor.status === "combinada" ? 1 : 0);
    expect(await disponivel(bel.id)).toBe(valor.status === "combinada" ? 0 : 3);
  });
});

describe("rotina", () => {
  it("C13 · Lia termina enquanto Ana toca em Hoje não: vale um, nunca os dois", async () => {
    const tarefa = await novaTarefa(ana, lia.id);
    const resultados = await Promise.allSettled<unknown>([
      lia.deps.execution.submit(tarefa.id, hoje()),
      ana.deps.exceptions.saveIfAbsent(
        { familyId: ana.familyId, childId: lia.id, createdBy: ana.id, taskId: tarefa.id, date: hoje(), kind: "cancelada" }, [tarefa.id]),
    ]);
    const { indice, erro } = vencedor(resultados);
    const enviadas = await numero(servico`select count(*) from public.task_completions where task_id = ${tarefa.id} and status = 'aguardando'`);
    const canceladas = await numero(servico`select count(*) from public.occurrence_exceptions where task_id = ${tarefa.id} and kind = 'cancelada'`);
    if (indice === 0) {
      expect(erro).toMatchObject({ code: "status_invalido" });
      expect([enviadas, canceladas]).toEqual([1, 0]);
    } else {
      expect(erro).toMatchObject({ code: "acao_nao_permitida" });
      expect([enviadas, canceladas]).toEqual([0, 1]);
    }
  });

  it("C14 · Ana e Caio editam a mesma tarefa: a segunda recebe conflito_de_versao, com quem e quando", async () => {
    const tarefa = await novaTarefa(ana, lia.id);
    const { indice, erro } = vencedor(await Promise.allSettled([
      ana.deps.tasksV2.replaceVersion(1, tarefa, { ...tarefa, title: "Mochila pela Ana" }),
      caio.deps.tasksV2.replaceVersion(1, tarefa, { ...tarefa, title: "Mochila pelo Caio" }),
    ]));
    const quem = indice === 0 ? "Ana" : "Caio";
    expect(erro).toMatchObject({ code: "conflito_de_versao", details: { por: quem, em: expect.any(String), versao: 2 } });
    expect(await ana.deps.tasksV2.findById(tarefa.id)).toMatchObject({ title: `Mochila pel${indice === 0 ? "a Ana" : "o Caio"}`, version: 2 });
  });
});
