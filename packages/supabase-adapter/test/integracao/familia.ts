import type { SupabaseClient } from "@supabase/supabase-js";
import { emailDeTeste, erro, hoje, linhas, novaCrianca, novaExperiencia, novaFamilia, novaTarefa, servico, type Crianca, type Responsavel } from "./apoio";

export const TABELAS = [
  "families", "guardians", "guardian_invites", "children", "child_pins", "child_sessions", "tasks", "task_completions",
  "occurrence_exceptions", "day_orders", "piece_ledger", "achievements", "rewards", "redemptions", "school_events",
  "alerts", "activity_log",
] as const;
export const VIEWS = ["child_balances", "child_skill_xp"] as const;
export type Tabela = (typeof TABELAS)[number];

interface Rotina { tarefa: string; ocorrencia: string; pedido: string }

export interface FamiliaCompleta {
  ana: Responsavel;
  lia: Crianca & Rotina;
  theo: Crianca & Rotina;
  experiencia: string;
  convite: string;
}

// Uma linha de cada tabela por criança. A tarefa, a ocorrência e o pedido devolvidos ficam aguardando.
async function rotina(ana: Responsavel, crianca: Crianca, experiencia: string): Promise<Crianca & Rotina> {
  const dia = hoje();
  const [ajuda, confirmar, livre, outraLivre, hojeNao] = await Promise.all([
    novaTarefa(ana, crianca.id, { confirmation: "automatica", pieces: 5 }),
    novaTarefa(ana, crianca.id),
    novaTarefa(ana, crianca.id, { period: "tarde", freeOrder: true }),
    novaTarefa(ana, crianca.id, { period: "tarde", freeOrder: true }),
    novaTarefa(ana, crianca.id),
  ]);
  await crianca.deps.execution.requestHelp(ajuda.id, dia);
  await crianca.deps.execution.submit(ajuda.id, dia);
  const ocorrencia = await crianca.deps.execution.submit(confirmar.id, dia);
  await crianca.deps.execution.reorder(dia, "tarde", [outraLivre.id, livre.id]);
  await ana.deps.exceptions.saveIfAbsent(
    { familyId: ana.familyId, childId: crianca.id, createdBy: ana.id, taskId: hojeNao.id, date: dia, kind: "cancelada" }, [hojeNao.id]);
  const pedido = await crianca.deps.redemptionCommands.request({ childId: crianca.id, rewardId: experiencia });
  await ana.deps.schoolEvents.save({ id: crypto.randomUUID(), familyId: ana.familyId, childId: crianca.id, kind: "prova", title: "Prova de frações", date: dia });
  return { ...crianca, tarefa: confirmar.id, ocorrencia: ocorrencia.id, pedido: pedido.id };
}

export async function familiaCompleta(): Promise<FamiliaCompleta> {
  const ana = await novaFamilia("Ana");
  const [lia, theo, experiencia, convite] = await Promise.all([
    novaCrianca(ana, "Lia"), novaCrianca(ana, "Theo"), novaExperiencia(ana, 2),
    ana.deps.invites.create(ana.id, emailDeTeste("Caio")),
  ]);
  return {
    ana, experiencia: experiencia.id, convite: convite.id,
    lia: await rotina(ana, lia, experiencia.id),
    theo: await rotina(ana, theo, experiencia.id),
  };
}

function naFamilia(tabela: string, f: FamiliaCompleta): [coluna: string, operador: "eq" | "in", valor: string] {
  if (tabela === "families") return ["id", "eq", f.ana.familyId];
  if (tabela === "child_pins") return ["child_id", "in", `(${f.lia.id},${f.theo.id})`];
  return ["family_id", "eq", f.ana.familyId];
}

export const lerDaFamilia = (db: SupabaseClient, tabela: string, f: FamiliaCompleta) => db.from(tabela).select("*").filter(...naFamilia(tabela, f));

export async function escritasAceitas(db: SupabaseClient, f: FamiliaCompleta, autor: string): Promise<string[]> {
  const aceitas: string[] = [];
  for (const tabela of TABELAS) {
    const insert = await erro(db.from(tabela).insert(linhaNova(tabela, f, autor)));
    if (insert?.code !== "42501") aceitas.push(`insert em ${tabela}: ${insert?.message ?? "aceito"}`);
    const update = await linhas(db.from(tabela).update(MUDANCA[tabela] ?? { family_id: f.ana.familyId }).filter(...naFamilia(tabela, f)).select());
    if (update !== "negado" && update.length) aceitas.push(`update em ${tabela}`);
    const remocao = await linhas(db.from(tabela).delete().filter(...naFamilia(tabela, f)).select());
    if (remocao !== "negado" && remocao.length) aceitas.push(`delete em ${tabela}`);
  }
  return aceitas;
}

// Linhas válidas: a recusa tem de vir do papel, e não de um campo errado ou de um gatilho
function linhaNova(tabela: Tabela, f: FamiliaCompleta, autor: string): Record<string, unknown> {
  const familia = f.ana.familyId;
  const crianca = f.lia.id;
  const dia = hoje();
  const porTabela: Record<Tabela, Record<string, unknown>> = {
    families: { name: "Outra família" },
    guardians: { id: autor, family_id: familia, name: "Intruso", email: "intruso@integracao.test" },
    guardian_invites: { family_id: familia, email: "intruso@integracao.test", invited_by: f.ana.id },
    children: { family_id: familia, name: "Intrusa", birth_date: "2016-01-01" },
    child_pins: { child_id: crianca, pin_hash: "0000" },
    child_sessions: { auth_uid: autor, family_id: familia, child_id: f.theo.id, expires_at: new Date(Date.now() + 3_600_000).toISOString() },
    tasks: { family_id: familia, child_id: crianca, title: "Sem permissão", icon: "x", skill: "casa", recurrence: { kind: "diaria" },
      period: "manha", confirmation: "automatica", pieces: 10 },
    task_completions: { family_id: familia, task_id: f.lia.tarefa, child_id: crianca, date: dia, status: "feita" },
    occurrence_exceptions: { family_id: familia, child_id: crianca, task_id: f.lia.tarefa, date: dia, kind: "cancelada" },
    day_orders: { family_id: familia, child_id: crianca, date: dia, period: "manha", task_ids: [f.lia.tarefa] },
    piece_ledger: { family_id: familia, child_id: crianca, amount: 100, kind: "bonus", ref_id: "intruso", seq: 1 },
    achievements: { family_id: familia, child_id: crianca, key: "rara:oculos_aurora" },
    rewards: { family_id: familia, title: "Sem permissão", icon: "x", cost: 1 },
    redemptions: { family_id: familia, reward_id: f.experiencia, child_id: crianca, cost: 1 },
    school_events: { family_id: familia, child_id: crianca, kind: "prova", title: "Sem permissão", date: dia },
    alerts: { family_id: familia, child_id: crianca, kind: "ajuda", ref_id: "intruso" },
    activity_log: { family_id: familia, action: "intruso", entity: "tasks" },
  };
  return porTabela[tabela];
}

const MUDANCA: Partial<Record<Tabela, Record<string, unknown>>> = {
  families: { name: "Alterada" }, guardians: { name: "Alterado" }, children: { name: "Alterada" },
  tasks: { title: "Alterada" }, rewards: { cost: 1 }, school_events: { title: "Alterado" },
  alerts: { read_at: new Date().toISOString() }, piece_ledger: { amount: 100 }, child_pins: { failed_attempts: 0 },
};

export type Chamada = [rpc: string, args: Record<string, unknown>];

// Com a família, os argumentos apontam para a Lia; sem ela, vão nulos, porque o papel é conferido antes de tudo.
// create_invite só entra sem a família: ele convida para a família de quem chama.
export function rpcsDoResponsavel(f?: FamiliaCompleta): Chamada[] {
  const v = <T>(valor: T) => (f ? valor : null);
  const occurrence = v(f?.lia.ocorrencia), task = v(f?.lia.tarefa), day = v(hoje()), level = v("sozinho");
  const chamadas: Chamada[] = [
    ["approve_completion", { occurrence, level }],
    ["approve_in_batch", { occurrences: v([occurrence]), level }],
    ["review_completion", { occurrence }],
    ["undo_approval", { occurrence }],
    ["correct_autonomy", { occurrence, level }],
    ["postpone_occurrence", { task, day, new_day: v("2099-01-01") }],
    ["cancel_occurrence", { task, day }],
    ["save_exception_if_absent", { task, day, new_day: null }],
    ["restore_occurrence", { task, day }],
    ["save_today_exception_if_absent", { task, day, expected_version: v(1), changes: v({ title: "Alterada" }) }],
    ["update_task", { task, expected_version: v(1), changes: v({ title: "Alterada" }) }],
    ["archive_task", { task, expected_version: v(1) }],
    ["decide_redemption", { redemption: v(f?.lia.pedido), approve: v(true) }],
    ["complete_redemption", { redemption: v(f?.lia.pedido) }],
    ["reschedule_redemption", { redemption: v(f?.lia.pedido), scheduled: null }],
    ["set_child_pin", { child: v(f?.lia.id), pin: v("1357") }],
    ["revoke_invite", { invite: v(f?.convite) }],
    ["delete_child", { child: v(f?.lia.id) }],
    ["delete_family", { family: v(f?.ana.familyId) }],
  ];
  return f ? chamadas : [...chamadas, ["create_invite", { invite_email: null }], ["load_example_family", {}], ["example_children", {}]];
}

export const RPCS_DA_CRIANCA: Chamada[] = [
  ["choose_option", { task: null, day: null, option: null }],
  ["start_task", { task: null, day: null }],
  ["advance_step", { occurrence: null, expected_step: null }],
  ["pause_task", { occurrence: null, elapsed: null }],
  ["resume_task", { occurrence: null }],
  ["request_help", {}],
  ["request_help_with_elapsed", { task: null, day: null, step: null, elapsed: null }],
  ["submit_task", { task: null, day: null }],
  ["reorder_day", { day: null, day_part: null, task_order: null }],
  ["request_redemption", { reward: null }],
  ["cancel_redemption", { redemption: null }],
  ["mark_achievement_seen", { keys: null }],
];

export const RPCS_DE_SESSAO: Chamada[] = [
  ["is_guardian", {}], ["current_child_id", {}], ["current_family_id", {}],
  ["sign_in_child", { child: null, pin: null }], ["sign_out_child", {}],
  ["create_family", { family_name: null, guardian_name: null }], ["accept_invite", { invite_code: null, guardian_name: null }],
];

export async function retrato(familyId: string): Promise<Record<string, string>> {
  const resultado: Record<string, string> = {};
  for (const tabela of TABELAS) {
    const onde = tabela === "families" ? "x.id = $1"
      : tabela === "child_pins" ? "x.child_id in (select c.id from public.children c where c.family_id = $1)"
      : "x.family_id = $1";
    const [linha] = await servico.unsafe(
      `select count(*) as n, md5(coalesce(string_agg(x::text, '|' order by x::text), '')) as h from public.${tabela} x where ${onde}`, [familyId]);
    resultado[tabela] = `${linha?.n}:${linha?.h}`;
  }
  return resultado;
}
