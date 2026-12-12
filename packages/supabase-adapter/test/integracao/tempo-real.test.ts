import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";
import { hoje, limpar, novaCrianca, novaFamilia, novaTarefa, servico, type Crianca, type Responsavel } from "./apoio";

interface Evento { tabela: string; tipo: string; linha: Record<string, unknown>; antes: Record<string, unknown> }
interface Ouvinte { eventos: Evento[]; sair: () => Promise<unknown> }

let ana: Responsavel;
let bia: Responsavel;
let lia: Crianca;
let theo: Crianca;
let daAna: Ouvinte;
let daLia: Ouvinte;
let daBia: Ouvinte;

async function ouvir(db: SupabaseClient, nome: string): Promise<Ouvinte> {
  const eventos: Evento[] = [];
  const canal = db.channel(`p13-${nome}`);
  for (const tabela of ["task_completions", "alerts", "redemptions"]) {
    canal.on("postgres_changes", { event: "*", schema: "public", table: tabela }, (payload) => {
      eventos.push({ tabela, tipo: payload.eventType, linha: payload.new as Record<string, unknown>, antes: payload.old as Record<string, unknown> });
    });
  }
  await new Promise<void>((resolve, reject) => {
    canal.subscribe((status, error) => {
      if (status === "SUBSCRIBED") resolve();
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") reject(error ?? new Error(status));
    });
  });
  return { eventos, sair: () => db.removeChannel(canal) };
}

async function esperar(condicao: () => boolean, ms = 15_000) {
  const limite = Date.now() + ms;
  while (!condicao()) {
    if (Date.now() > limite) return false;
    await new Promise((r) => setTimeout(r, 100));
  }
  return true;
}

const recebeu = (o: Ouvinte, tabela: string, campo: string, valor: unknown) => o.eventos.some((e) => e.tabela === tabela && e.linha[campo] === valor);
// Os DELETEs de outros arquivos, que limpam as famílias em paralelo, chegam a todos (último teste)
const semDelete = (eventos: Evento[]) => eventos.filter((e) => e.tipo !== "DELETE");

beforeAll(async () => {
  [ana, bia] = await Promise.all([novaFamilia("Ana"), novaFamilia("Bia")]);
  const [criancaLia, criancaTheo, bento] = await Promise.all([novaCrianca(ana, "Lia"), novaCrianca(ana, "Theo"), novaCrianca(bia, "Bento")]);
  [lia, theo] = [criancaLia, criancaTheo];
  [daAna, daLia, daBia] = await Promise.all([ouvir(ana.db, "ana"), ouvir(lia.db, "lia"), ouvir(bia.db, "bia")]);

  // Logo depois do supabase start, o Realtime cria o slot de replicação na primeira assinatura e
  // perde o que foi gravado antes. Repete até cada canal receber um evento que é dele.
  for (let tentativa = 0; tentativa < 30; tentativa++) {
    const [daLiaAntes, doBentoAntes] = await Promise.all([novaTarefa(ana, lia.id), novaTarefa(bia, bento.id)]);
    await Promise.all([lia.deps.execution.start(daLiaAntes.id, hoje()), bento.deps.execution.start(doBentoAntes.id, hoje())]);
    if (await esperar(() => [daAna, daLia, daBia].every((o) => semDelete(o.eventos).length > 0), 2_000)) return;
  }
  throw new Error("O Realtime não entregou nenhum evento");
}, 120_000);

afterAll(async () => {
  await Promise.all([daAna, daLia, daBia].map((o) => o?.sair()));
  await limpar();
});

it("P13 · Lia recebe só os eventos dela, e o responsável B não recebe nada da família A", async () => {
  const [daLiaHoje, doTheoHoje] = await Promise.all([novaTarefa(ana, lia.id), novaTarefa(ana, theo.id)]);
  const [enviadaLia, enviadaTheo] = await Promise.all([
    lia.deps.execution.submit(daLiaHoje.id, hoje()), theo.deps.execution.submit(doTheoHoje.id, hoje()),
  ]);
  expect(await esperar(() => [enviadaLia.id, enviadaTheo.id]
    .every((id) => recebeu(daAna, "task_completions", "id", id) && recebeu(daAna, "alerts", "ref_id", id))), "Ana recebe tudo").toBe(true);
  expect(await esperar(() => recebeu(daLia, "task_completions", "id", enviadaLia.id)), "Lia recebe o dela").toBe(true);
  await new Promise((r) => setTimeout(r, 1_500));

  expect(semDelete(daLia.eventos).filter((e) => e.tabela !== "task_completions" || e.linha.child_id !== lia.id)).toEqual([]);
  expect(semDelete(daBia.eventos).filter((e) => e.linha.family_id !== bia.familyId)).toEqual([]);
});

it("P13 · o DELETE chega a quem assina a tabela, só com o id: o Realtime não aplica a RLS no delete", async () => {
  const [alerta] = await servico`
    delete from public.alerts where id = (select id from public.alerts where family_id = ${ana.familyId} limit 1) returning id`;
  expect(await esperar(() => daBia.eventos.some((e) => e.tipo === "DELETE" && e.antes.id === alerta!.id))).toBe(true);
  expect(daBia.eventos.filter((e) => e.tipo === "DELETE").map((e) => Object.keys(e.antes))).toEqual(
    daBia.eventos.filter((e) => e.tipo === "DELETE").map(() => ["id"]));
});
