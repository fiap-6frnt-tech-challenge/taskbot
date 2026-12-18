"use server";

import { redirect } from "next/navigation";
import { DomainError } from "@taskbot/domain";
import { exigirResponsavel, getDeps } from "@/infra/container";
import { abrirSessaoAnonima, encerrarSessao, esquecerPerfis, guardarPerfis, perfisDasCriancas, perfisDoAparelho } from "@/infra/crianca";

export interface EstadoDoPin {
  erro?: string;
}

// ADR-003: sem culpa e sem contagem regressiva
const PIN_ERRADO = "Esse PIN não confere. Vamos tentar de novo?";
const BLOQUEADO = "Vamos tentar de novo daqui a pouco.";
const INDISPONIVEL = "Não conseguimos falar com o servidor agora. Tente de novo daqui a pouco.";

/** "Entregar para a criança": guarda os perfis no navegador, encerra a sessão do responsável e abre a anônima. */
export async function entregarParaCrianca() {
  const { deps, responsavel } = await exigirResponsavel("/painel");
  const criancas = await deps.children.listByFamily(responsavel.familyId);
  await guardarPerfis(perfisDasCriancas(criancas));
  // Se a sessão anônima não abrir agora, o PIN tenta de novo e mostra o erro
  await abrirSessaoAnonima().catch(() => undefined);
  redirect("/quem-vai-usar");
}

export async function entrarComoCrianca(_: EstadoDoPin, form: FormData): Promise<EstadoDoPin> {
  const childId = form.get("crianca");
  const pin = form.get("pin");
  // Só os perfis entregues a este navegador
  if (typeof childId !== "string" || !(await perfisDoAparelho()).some((p) => p.id === childId)) redirect("/quem-vai-usar");
  if (typeof pin !== "string" || !/^\d{4}$/.test(pin)) return { erro: "Digite os 4 números do PIN." };
  try {
    await abrirSessaoAnonima();
    const r = await (await getDeps()).childSession.signIn(childId, pin);
    if (!r.ok) return { erro: PIN_ERRADO };
  } catch (erro) {
    return { erro: erro instanceof DomainError && erro.code === "pin_bloqueado" ? BLOQUEADO : INDISPONIVEL };
  }
  redirect("/meu-dia");
}

/** Volta a "Quem vai usar?". A sessão anônima continua; o próximo PIN troca o vínculo. */
export async function trocarDePerfil() {
  await (await getDeps()).childSession.signOut().catch(() => undefined);
  redirect("/quem-vai-usar");
}

/** Esquece os perfis e encerra qualquer sessão. Voltar a usar pede a senha de um responsável. */
export async function sairDoAparelho() {
  await esquecerPerfis();
  await (await getDeps()).childSession.signOut().catch(() => undefined);
  await encerrarSessao();
  redirect("/entrar");
}
