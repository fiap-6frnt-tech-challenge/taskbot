import "server-only";
import { cache } from "react";
import type { FamilyId, GuardianId } from "@taskbot/domain";
import { createInMemoryDeps, lia, theo, responsaveis, tarefasDemo, recompensasDemo, agendaDemo } from "@taskbot/domain/testing";
import { createSupabaseDeps } from "@taskbot/supabase-adapter";
import { clienteDaRequisicao } from "./supabase";

/**
 * Composição (injeção de dependências).
 * SPIKE B: com Supabase, um container por requisição (cliente com os cookies de quem pediu);
 * sem variáveis, o modo demonstração continua com um único container em memória no processo.
 */
const demo = createInMemoryDeps({
  children: [lia, theo],
  guardians: responsaveis,
  tasks: tarefasDemo,
  rewards: recompensasDemo,
  schoolEvents: agendaDemo,
});

export type Deps = typeof demo;

export interface Sessao {
  demo: boolean;
  deps: Deps;
  /** null quando não há responsável logado (sem sessão, ou sessão anônima da criança). */
  responsavel: { id: GuardianId; familyId: FamilyId; nome: string } | null;
}

/** `cache` do React: Server Components e Server Actions da mesma requisição dividem o container. */
export const getSessao = cache(async (): Promise<Sessao> => {
  const cliente = await clienteDaRequisicao();
  if (!cliente) {
    const r = responsaveis[0]!;
    return { demo: true, deps: demo, responsavel: { id: r.id, familyId: r.familyId, nome: r.name } };
  }
  const deps = createSupabaseDeps(cliente) as unknown as Deps;
  // getClaims confere a assinatura do JWT; getSession só lê o cookie e não deve decidir acesso
  const { data } = await cliente.auth.getClaims();
  const sub = data?.claims.sub;
  const guardian = sub && !data.claims.is_anonymous ? await deps.guardians.findById(sub) : null;
  return {
    demo: false,
    deps,
    responsavel: guardian ? { id: guardian.id, familyId: guardian.familyId, nome: guardian.name } : null,
  };
});

/** Ações de conta (auth não é porta do domínio): ficam na infra, junto do cliente. */
export async function entrarComSenha(email: string, senha: string) {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return { ok: true as const };
  const { error } = await cliente.auth.signInWithPassword({ email, password: senha });
  return error ? { ok: false as const } : { ok: true as const };
}

export async function cadastrarFamilia(email: string, senha: string, nome: string, familia: string) {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return { ok: true as const };
  const { error } = await cliente.auth.signUp({ email, password: senha });
  if (error) return { ok: false as const };
  const { error: e2 } = await cliente.rpc("create_family", { family_name: familia, guardian_name: nome });
  return e2 ? { ok: false as const } : { ok: true as const };
}

export async function sair() {
  const cliente = await clienteDaRequisicao();
  await cliente?.auth.signOut();
}

export const DEMO_FAMILY_ID = lia.familyId;
export const DEMO_CHILD_ID = lia.id;
export const DEMO_GUARDIAN_ID = responsaveis[0]!.id;
