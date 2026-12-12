import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  aguardando, convidar, darPecas, erro, hoje, limpar, novaCrianca, novaExperiencia, novaFamilia, novaTarefa, numero, servico,
  type Crianca, type Responsavel,
} from "./apoio";

let ana: Responsavel;
let caio: Responsavel;
let lia: Crianca;
let theo: Crianca;

beforeAll(async () => {
  ana = await novaFamilia("Ana");
  [caio, lia, theo] = await Promise.all([convidar(ana, "Caio"), novaCrianca(ana, "Lia"), novaCrianca(ana, "Theo")]);
});
afterAll(limpar);

const lancamentos = (ref: string, kind: string) => numero(servico`select count(*) from public.piece_ledger where ref_id = ${ref} and kind = ${kind}`);
const disponivel = (child: string) => numero(servico`select available from public.child_balances where child_id = ${child}`);
const registros = (acao: string, entidade: string) =>
  numero(servico`select count(*) from public.activity_log where action = ${acao} and entity_id = ${entidade}`);

describe("tarefas", () => {
  it("C01 · Lia toca duas vezes em Terminei: uma ocorrência e um alerta", async () => {
    const tarefa = await novaTarefa(ana, lia.id);
    const primeira = await lia.deps.execution.submit(tarefa.id, hoje());
    const segunda = await lia.deps.execution.submit(tarefa.id, hoje());
    expect(segunda).toEqual(primeira);
    expect(primeira.status).toBe("aguardando");
    expect(await numero(servico`select count(*) from public.task_completions where task_id = ${tarefa.id}`)).toBe(1);
    expect(await numero(servico`select count(*) from public.alerts where kind = 'aguardando' and ref_id = ${primeira.id}`)).toBe(1);
    expect(await registros("terminar", primeira.id)).toBe(1);
  });

  it("C01 · na confirmação automática, dois toques em Terminei creditam uma vez", async () => {
    const tarefa = await novaTarefa(ana, lia.id, { confirmation: "automatica", pieces: 4 });
    const antes = await disponivel(lia.id);
    const feita = await lia.deps.execution.submit(tarefa.id, hoje());
    expect(await lia.deps.execution.submit(tarefa.id, hoje())).toEqual(feita);
    expect(feita).toMatchObject({ status: "feita", autonomy: "sozinho" });
    expect(await lancamentos(feita.id, "tarefa")).toBe(1);
    expect(await disponivel(lia.id)).toBe(antes + 4);
  });

  it("C03 · Ana aprova duas vezes com os mesmos dados: o estado atual, sem novo lançamento", async () => {
    const { ocorrencia } = await aguardando(ana, lia);
    const aprovar = () => ana.deps.approvals.approve({ guardianId: ana.id, occurrenceId: ocorrencia, autonomy: "sozinho" });
    const primeira = await aprovar();
    expect(await aprovar()).toEqual(primeira);
    expect(await lancamentos(ocorrencia, "tarefa")).toBe(1);
    expect(await registros("aprovar", ocorrencia)).toBe(1);
  });

  it("C07 · Desfazer: com as peças reservadas não desfaz; duas vezes, um estorno; aprovar de novo usa seq 2; depois de 10 minutos, não desfaz", async () => {
    const nina = await novaCrianca(ana, "Nina");
    const { ocorrencia } = await aguardando(ana, nina, { pieces: 3 });
    const aprovar = () => ana.deps.approvals.approve({ guardianId: ana.id, occurrenceId: ocorrencia, autonomy: "sozinho" });
    const desfazer = () => ana.deps.approvals.undo({ guardianId: ana.id, occurrenceId: ocorrencia });
    await aprovar();

    const experiencia = await novaExperiencia(ana, 3);
    const pedido = await nina.deps.redemptionCommands.request({ childId: nina.id, rewardId: experiencia.id });
    await expect(desfazer()).rejects.toMatchObject({ code: "acao_nao_permitida", details: { motivo: "pecas_reservadas" } });
    expect(await ana.deps.occurrences.findById(ocorrencia)).toMatchObject({ status: "feita" });
    expect(await lancamentos(ocorrencia, "estorno")).toBe(0);
    await nina.deps.redemptionCommands.cancel({ childId: nina.id, redemptionId: pedido.id });

    const desfeita = await desfazer();
    expect(await desfazer()).toEqual(desfeita);
    expect(desfeita.status).toBe("aguardando");
    expect(await lancamentos(ocorrencia, "estorno")).toBe(1);
    expect(await disponivel(nina.id)).toBe(0);

    await aprovar();
    expect(await numero(servico`select max(seq) from public.piece_ledger where ref_id = ${ocorrencia} and kind = 'tarefa'`)).toBe(2);
    await servico`update public.task_completions set approved_at = now() - interval '11 minutes' where id = ${ocorrencia}`;
    await expect(desfazer()).rejects.toMatchObject({ code: "acao_nao_permitida", details: { motivo: "prazo" } });
    expect(await disponivel(nina.id)).toBe(3);
  });

  it("C08 · corrigir para baixo não tira pontos, e corrigir duas vezes para cima soma uma vez", async () => {
    const { ocorrencia } = await aguardando(ana, lia, { skill: "casa" });
    await ana.deps.approvals.approve({ guardianId: ana.id, occurrenceId: ocorrencia, autonomy: "com_ajuda" });
    const corrigir = (autonomy: "sozinho" | "com_lembrete") => ana.deps.approvals.correctAutonomy({ guardianId: ana.id, occurrenceId: ocorrencia, autonomy });
    expect(await corrigir("sozinho")).toMatchObject({ autonomy: "sozinho", xp: 25 });
    expect(await corrigir("sozinho")).toMatchObject({ autonomy: "sozinho", xp: 25 });
    expect(await corrigir("com_lembrete")).toMatchObject({ autonomy: "com_lembrete", xp: 25 });
    expect(await registros("corrigir_autonomia", ocorrencia)).toBe(2);
  });

  it("C15 · Lia pede ajuda três vezes: um alerta aberto; depois de lido, um novo pedido gera outro", async () => {
    const tarefa = await novaTarefa(ana, lia.id);
    for (let i = 0; i < 3; i++) await lia.deps.execution.requestHelp(tarefa.id, hoje(), 0);
    const ocorrencia = (await lia.deps.occurrences.findByTaskAndDate(tarefa.id, hoje()))!.id;
    const alertas = (abertos: boolean) => numero(abertos
      ? servico`select count(*) from public.alerts where kind = 'ajuda' and ref_id = ${ocorrencia} and read_at is null`
      : servico`select count(*) from public.alerts where kind = 'ajuda' and ref_id = ${ocorrencia}`);
    expect(await alertas(false)).toBe(1);

    const alerta = (await ana.deps.alerts.list(ana.familyId)).find((a) => a.refId === ocorrencia);
    await ana.deps.alerts.markRead(ana.familyId, alerta!.id, new Date());
    await lia.deps.execution.requestHelp(tarefa.id, hoje(), 1);
    expect(await alertas(true)).toBe(1);
    expect(await alertas(false)).toBe(2);
  });

  it("C15 · o pedido de ajuda fora de uma tarefa também abre um alerta só", async () => {
    for (let i = 0; i < 3; i++) await theo.deps.execution.requestHelp();
    expect(await numero(servico`select count(*) from public.alerts where kind = 'ajuda' and ref_id = ${theo.id} and read_at is null`)).toBe(1);
  });

  it("C18 · uma ação recusada não deixa alerta, lançamento nem histórico", async () => {
    const { tarefa, ocorrencia } = await aguardando(ana, theo);
    await ana.deps.approvals.approve({ guardianId: ana.id, occurrenceId: ocorrencia, autonomy: "sozinho" });
    const rastro = () => Promise.all(["alerts", "piece_ledger", "activity_log"].map((tabela) =>
      numero(servico.unsafe(`select count(*) from public.${tabela} where family_id = $1`, [ana.familyId]))));
    const antes = await rastro();
    await expect(caio.deps.approvals.approve({ guardianId: caio.id, occurrenceId: ocorrencia, autonomy: "com_lembrete" }))
      .rejects.toMatchObject({ code: "status_invalido", details: { por: "Ana", estado: "feita" } });
    await expect(caio.deps.execution.review(ocorrencia)).rejects.toMatchObject({ code: "status_invalido" });
    await expect(theo.deps.execution.requestHelp(tarefa, hoje())).rejects.toMatchObject({ code: "status_invalido" });
    expect(await rastro()).toEqual(antes);
  });
});

describe("trocas", () => {
  it("C09 · pedir a mesma troca duas vezes: um pedido e uma reserva", async () => {
    const sol = await novaCrianca(ana, "Sol");
    await darPecas(ana, sol, 5);
    const experiencia = await novaExperiencia(ana, 3);
    const pedir = () => sol.deps.redemptionCommands.request({ childId: sol.id, rewardId: experiencia.id });
    const primeiro = await pedir();
    expect((await pedir()).id).toBe(primeiro.id);
    expect(await numero(servico`select count(*) from public.redemptions where child_id = ${sol.id}`)).toBe(1);
    expect(await numero(servico`select count(*) from public.alerts where kind = 'troca' and ref_id = ${primeiro.id}`)).toBe(1);
    expect(await disponivel(sol.id)).toBe(2);
  });

  it("C11 · aprovar a mesma troca duas vezes debita uma vez", async () => {
    const rui = await novaCrianca(ana, "Rui");
    await darPecas(ana, rui, 4);
    const experiencia = await novaExperiencia(ana, 4);
    const pedido = await rui.deps.redemptionCommands.request({ childId: rui.id, rewardId: experiencia.id });
    const aprovar = () => ana.deps.redemptionCommands.decide({ guardianId: ana.id, redemptionId: pedido.id, approve: true, scheduledFor: hoje() });
    const combinada = await aprovar();
    expect(await aprovar()).toEqual(combinada);
    expect(await lancamentos(pedido.id, "troca")).toBe(1);
    expect(await disponivel(rui.id)).toBe(0);
  });

  it("C12 · marcar como realizada duas vezes: um selo para cada criança da família", async () => {
    const selo = await novaExperiencia(ana, 2, true);
    await darPecas(ana, lia, 2);
    const pedido = await lia.deps.redemptionCommands.request({ childId: lia.id, rewardId: selo.id });
    await ana.deps.redemptionCommands.decide({ guardianId: ana.id, redemptionId: pedido.id, approve: true });
    const realizar = () => ana.deps.redemptionCommands.complete({ guardianId: ana.id, redemptionId: pedido.id });
    const realizada = await realizar();
    expect(await realizar()).toEqual(realizada);
    expect(realizada.status).toBe("realizada");
    const selos = await servico`select child_id, count(*)::int as n from public.achievements where key = ${`selo:${selo.id}`} group by child_id`;
    const criancas = await servico`select id from public.children where family_id = ${ana.familyId}`;
    expect(selos.map((s) => s.child_id).sort()).toEqual(criancas.map((c) => c.id).sort());
    expect(selos.every((s) => s.n === 1)).toBe(true);
  });
});

describe("extrato e histórico", () => {
  it("C17 · update e delete em piece_ledger e activity_log são recusados, inclusive com a conexão de serviço", async () => {
    for (const tabela of ["piece_ledger", "activity_log"]) {
      const [linha] = await servico.unsafe(`select id from public.${tabela} where family_id = $1 limit 1`, [ana.familyId]);
      expect(await erro(ana.db.from(tabela).update({ family_id: ana.familyId }).eq("id", linha!.id)), tabela).toMatchObject({ code: "42501" });
      expect(await erro(ana.db.from(tabela).delete().eq("id", linha!.id)), tabela).toMatchObject({ code: "42501" });
      await expect(servico.unsafe(`update public.${tabela} set created_at = now() where id = $1`, [linha!.id])).rejects.toMatchObject({ message: "acao_nao_permitida" });
      await expect(servico.unsafe(`delete from public.${tabela} where id = $1`, [linha!.id])).rejects.toMatchObject({ message: "acao_nao_permitida" });
    }
  });
});
