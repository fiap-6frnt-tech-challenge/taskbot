import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { expect, inject } from "vitest";
import { createReward, createTask, toIsoDate, type Task, type TaskFields } from "@taskbot/domain";
import { createSupabaseDeps } from "../../src";

const { url, chave, banco } = inject("supabase");

export type Deps = ReturnType<typeof createSupabaseDeps>;
export interface Conta { nome: string; id: string; email: string; db: SupabaseClient; deps: Deps }
export interface Responsavel extends Conta { familyId: string }
export interface Crianca { nome: string; id: string; authId: string; db: SupabaseClient; deps: Deps }

// Conexão de serviço: só para o que a API não deixa (recuar um horário), conferir o banco por fora e limpar
export const servico = postgres(banco, { max: 4, onnotice: () => {} });

export const PIN = "2468";
export const SENHA = "senha-de-teste";
const rodada = Math.random().toString(36).slice(2, 8);
let contas = 0;
const familias: string[] = [];
const usuarios: string[] = [];

export const hoje = (timezone = "America/Sao_Paulo") => toIsoDate(new Date(), timezone);
export const emailDeTeste = (nome: string) => `${nome.toLowerCase()}.${rodada}.${++contas}@integracao.test`;

export function cliente(): SupabaseClient {
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

export async function novaConta(nome: string): Promise<Conta> {
  const db = cliente();
  const email = emailDeTeste(nome);
  const { data, error } = await db.auth.signUp({ email, password: SENHA });
  if (error) throw error;
  if (!data.user || !data.session) throw new Error("Cadastro sem sessão: confira auth.email.enable_confirmations = false");
  usuarios.push(data.user.id);
  return { nome, id: data.user.id, email, db, deps: createSupabaseDeps(db) };
}

export async function novaFamilia(nome: string): Promise<Responsavel> {
  const conta = await novaConta(nome);
  const { data, error } = await conta.db.rpc("create_family", { family_name: `Família de ${nome}`, guardian_name: nome });
  if (error) throw error;
  familias.push(data);
  return { ...conta, familyId: data };
}

export async function convidar(anfitriao: Responsavel, nome: string): Promise<Responsavel> {
  const conta = await novaConta(nome);
  const convite = await anfitriao.deps.invites.create(anfitriao.id, conta.email);
  await conta.deps.invites.accept({ guardianId: conta.id, email: conta.email, code: convite.code, name: nome });
  return { ...conta, familyId: anfitriao.familyId };
}

export async function novoPerfil(responsavel: Responsavel, nome: string): Promise<string> {
  const { data, error } = await responsavel.db.from("children")
    .insert({ family_id: responsavel.familyId, name: nome, birth_date: "2016-05-10" }).select("id").single();
  if (error) throw error;
  await responsavel.deps.childSession.setPin(responsavel.id, data.id, PIN);
  return data.id;
}

export async function sessaoAnonima() {
  const db = cliente();
  const { data, error } = await db.auth.signInAnonymously();
  if (error) throw error;
  if (!data.user) throw new Error("Sessão anônima sem usuário");
  usuarios.push(data.user.id);
  return { db, deps: createSupabaseDeps(db), authId: data.user.id };
}

export async function entrarComo(nome: string, childId: string): Promise<Crianca> {
  const sessao = await sessaoAnonima();
  const entrada = await sessao.deps.childSession.signIn(childId, PIN);
  if (!entrada.ok) throw new Error(`PIN recusado para ${nome}`);
  return { ...sessao, nome, id: childId };
}

export async function novaCrianca(responsavel: Responsavel, nome: string): Promise<Crianca> {
  return entrarComo(nome, await novoPerfil(responsavel, nome));
}

export function novaTarefa(responsavel: Responsavel, childId: string, campos: Partial<TaskFields> = {}): Promise<Task> {
  return createTask(responsavel.deps, {
    guardianId: responsavel.id,
    task: {
      familyId: responsavel.familyId, childId, title: "Arrumar a mochila", icon: "mochila", skill: "organizacao",
      steps: [], recurrence: { kind: "diaria" }, period: "noite", confirmation: "responsavel", pieces: 3, freeOrder: false,
      ...campos,
    },
  });
}

export function novaExperiencia(responsavel: Responsavel, cost: number, familySeal = false) {
  return createReward(responsavel.deps, { guardianId: responsavel.id, title: "Cinema com pipoca", icon: "pipoca", cost, familySeal });
}

export async function darPecas(responsavel: Responsavel, crianca: Crianca, ...pecas: number[]) {
  for (const pieces of pecas) {
    const tarefa = await novaTarefa(responsavel, crianca.id, { confirmation: "automatica", pieces });
    await crianca.deps.execution.submit(tarefa.id, hoje());
  }
}

export async function aguardando(responsavel: Responsavel, crianca: Crianca, campos: Partial<TaskFields> = {}) {
  const tarefa = await novaTarefa(responsavel, crianca.id, campos);
  return { tarefa: tarefa.id, ocorrencia: (await crianca.deps.execution.submit(tarefa.id, hoje())).id };
}

export function vencedor<T>(resultados: PromiseSettledResult<T>[]) {
  const venceu = resultados.filter((r): r is PromiseFulfilledResult<T> => r.status === "fulfilled");
  const perdeu = resultados.filter((r): r is PromiseRejectedResult => r.status === "rejected");
  expect(venceu, "uma das chamadas vale").toHaveLength(1);
  expect(perdeu, "a outra é recusada").toHaveLength(1);
  return { valor: venceu[0]!.value, indice: resultados.indexOf(venceu[0]!), erro: perdeu[0]!.reason as unknown };
}

type Resposta = { data: unknown; error: { code: string; message: string } | null };

export async function linhas(consulta: PromiseLike<Resposta>): Promise<unknown[] | "negado"> {
  const { data, error } = await consulta;
  if (error?.code === "42501") return "negado";
  if (error) throw new Error(`${error.code}: ${error.message}`);
  return data as unknown[];
}

export async function erro(consulta: PromiseLike<Resposta>) {
  const { error } = await consulta;
  return error ? { code: error.code, message: error.message } : null;
}

export async function numero(consulta: PromiseLike<readonly Record<string, unknown>[]>): Promise<number> {
  const [linha] = await consulta;
  return Number(Object.values(linha ?? {})[0]);
}

export async function limpar() {
  if (familias.length) await servico`delete from public.families where id in ${servico(familias)}`;
  // A família de exemplo nasce na RPC, fora de novaFamilia
  if (usuarios.length) await servico`delete from public.families where id in (select family_id from public.guardians where id in ${servico(usuarios)})`;
  if (usuarios.length) await servico`delete from auth.users where id in ${servico(usuarios)}`;
  await servico.end();
}
