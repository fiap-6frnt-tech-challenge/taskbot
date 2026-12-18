import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ageOn, resolveInterfaceMode, ROBOT_COLORS, type Child, type ChildId, type InterfaceMode, type RobotColor } from "@taskbot/domain";
import { getDeps } from "./container";
import { clienteDaRequisicao } from "./supabase";

/**
 * Acesso da criança na web (ADR-003): o responsável entrega o aparelho, a sessão dele sai e uma
 * sessão anônima fica no cookie. A criança escolhe o perfil e digita o PIN, que vincula a sessão.
 */

export interface PerfilDoAparelho {
  id: ChildId;
  nome: string;
  modo: InterfaceMode;
  idade: number;
  cor: RobotColor;
}

// A sessão anônima não lê a lista de crianças: os perfis ficam no aparelho, como no app
const COOKIE_DOS_PERFIS = "taskbot-perfis";

export function perfisDasCriancas(criancas: Child[], hoje = new Date()): PerfilDoAparelho[] {
  return criancas.map((c) => ({ id: c.id, nome: c.name, modo: resolveInterfaceMode(c, hoje), idade: ageOn(c.birthDate, hoje), cor: c.robotColor }));
}

function perfilValido(valor: unknown): valor is PerfilDoAparelho {
  const p = valor as Partial<PerfilDoAparelho> | null;
  return (
    typeof p?.id === "string" &&
    typeof p.nome === "string" &&
    (p.modo === "atelie" || p.modo === "laboratorio") &&
    typeof p.idade === "number" &&
    ROBOT_COLORS.includes(p.cor as RobotColor)
  );
}

/** Perfis guardados neste navegador. O cookie vem do cliente: o que não tiver o formato certo é ignorado. */
export async function perfisDoAparelho(): Promise<PerfilDoAparelho[]> {
  const valor = (await cookies()).get(COOKIE_DOS_PERFIS)?.value;
  if (!valor) return [];
  try {
    const lista: unknown = JSON.parse(valor);
    return Array.isArray(lista) ? lista.filter(perfilValido) : [];
  } catch {
    return [];
  }
}

export async function guardarPerfis(perfis: PerfilDoAparelho[]) {
  (await cookies()).set(COOKIE_DOS_PERFIS, JSON.stringify(perfis), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function esquecerPerfis() {
  (await cookies()).delete(COOKIE_DOS_PERFIS);
}

/** Garante a sessão anônima da criança. Se houver outra (a do responsável), ela sai antes. Sem Supabase, não faz nada. */
export async function abrirSessaoAnonima() {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return;
  const { data } = await cliente.auth.getClaims();
  if (data?.claims?.is_anonymous) return;
  if (data?.claims) await cliente.auth.signOut({ scope: "local" });
  const { error } = await cliente.auth.signInAnonymously();
  if (error) throw error;
}

/** Encerra qualquer sessão neste navegador. */
export async function encerrarSessao() {
  const cliente = await clienteDaRequisicao();
  await cliente?.auth.signOut({ scope: "local" });
}

/**
 * Para as páginas e ações da área da criança. Sem vínculo válido (vencido, de responsável ou sem
 * sessão), volta para "Quem vai usar?". O banco confere de novo (RLS).
 */
export async function exigirCrianca() {
  const deps = await getDeps();
  const childId = await deps.childSession.currentChildId().catch(() => null);
  if (!childId) redirect("/quem-vai-usar");
  return { deps, childId };
}
