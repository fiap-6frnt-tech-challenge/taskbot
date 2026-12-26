import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { JwtPayload } from "@supabase/supabase-js";
import type { FamilyId, GuardianId } from "@taskbot/domain";
import { createInMemoryDeps, familiaSouza, lia, theo, responsaveis, tarefasDemo, recompensasDemo, agendaDemo, lancamentosDemo, ocorrenciasDemo } from "@taskbot/domain/testing";
import { createSupabaseDeps } from "@taskbot/supabase-adapter";
import { relogioDoE2E } from "./relogio-do-e2e";
import { clienteDaRequisicao, configDoSupabase } from "./supabase";

/**
 * Composição (injeção de dependências), o único lugar da web que escolhe o adaptador.
 * - Com Supabase: um container por requisição, com o cliente dos cookies de quem pediu.
 * - Sem variáveis (modo demonstração): um único container em memória no processo. O estado vale
 *   para todos os visitantes até o servidor reiniciar.
 *
 * Telas e ações nunca criam cliente: família e responsável vêm de `getSessao()`.
 */
export const PIN_DA_DEMONSTRACAO = "1234";

const demonstracao = createInMemoryDeps({
  families: [familiaSouza],
  children: [lia, theo],
  guardians: responsaveis,
  tasks: tarefasDemo,
  rewards: recompensasDemo,
  schoolEvents: agendaDemo,
  // Saldo e pontos de partida do roteiro (12 e 30 peças; 90 e 40 pontos)
  ledger: lancamentosDemo,
  occurrences: ocorrenciasDemo,
  // PIN de Lia e Theo no modo demonstração, o mesmo do app
  pins: { [lia.id]: PIN_DA_DEMONSTRACAO, [theo.id]: PIN_DA_DEMONSTRACAO },
});
const responsavelDaDemonstracao = responsaveis[0]!;

export type Deps = typeof demonstracao | ReturnType<typeof createSupabaseDeps>;

export interface Responsavel {
  id: GuardianId;
  familyId: FamilyId;
  nome: string;
}

export interface Sessao {
  demo: boolean;
  deps: Deps;
  /** Conta de responsável (e-mail e senha). null sem sessão ou na sessão anônima da criança. */
  conta: { id: string; nome: string; email: string } | null;
  /** O responsável da família. null enquanto a conta ainda não criou a família. */
  responsavel: Responsavel | null;
}

/** Decidido no build: as variáveis NEXT_PUBLIC_* entram no código. */
export function emModoDemonstracao() {
  return configDoSupabase() === null;
}

/** Nome guardado no cadastro (`options.data` do signUp). */
export function nomeDaConta(claims: JwtPayload) {
  const nome: unknown = claims.user_metadata?.nome;
  return typeof nome === "string" ? nome.trim() : "";
}

/** As dependências dos casos de uso para esta requisição. */
export const getDeps = cache(async (): Promise<Deps> => {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return demonstracao;
  const deps = createSupabaseDeps(cliente);
  const relogio = await relogioDoE2E();
  return relogio ? { ...deps, clock: relogio } : deps;
});

/** Quem está usando e com quais dependências. Server Components e Server Actions da mesma requisição dividem o resultado. */
export const getSessao = cache(async (): Promise<Sessao> => {
  const deps = await getDeps();
  const cliente = await clienteDaRequisicao();
  if (!cliente) {
    const r = responsavelDaDemonstracao;
    return { demo: true, deps, conta: { id: r.id, nome: r.name, email: r.email }, responsavel: { id: r.id, familyId: r.familyId, nome: r.name } };
  }
  const { data } = await cliente.auth.getClaims();
  const claims = data?.claims;
  if (!claims || claims.is_anonymous) return { demo: false, deps, conta: null, responsavel: null };
  // Pela RLS, uma conta sem família não lê nenhuma linha de responsável: a família ainda não existe
  const guardian = await deps.guardians.findById(claims.sub);
  return {
    demo: false,
    deps,
    conta: { id: claims.sub, nome: nomeDaConta(claims), email: claims.email ?? "" },
    responsavel: guardian ? { id: guardian.id, familyId: guardian.familyId, nome: guardian.name } : null,
  };
});

/**
 * Para as páginas e ações da área dos pais. Sem conta, vai para /entrar (e volta depois);
 * com conta e sem família, vai para /criar-familia. O proxy já barra quem não entrou,
 * mas não é a única defesa.
 */
export async function exigirResponsavel(voltar: string) {
  const sessao = await getSessao();
  if (!sessao.conta) redirect(`/entrar?voltar=${encodeURIComponent(voltar)}`);
  if (!sessao.responsavel) redirect("/criar-familia");
  return { demo: sessao.demo, deps: sessao.deps, responsavel: sessao.responsavel };
}

