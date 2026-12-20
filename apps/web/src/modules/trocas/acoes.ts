"use server";

import { refresh } from "next/cache";
import { completeRedemption, decideRedemption, DomainError, isIsoDate, rescheduleRedemption } from "@taskbot/domain";
import { exigirResponsavel, type Deps } from "@/infra/container";

export type Resposta = { ok: true } | { ok: false; conflito?: Record<string, unknown>; erro?: string };

async function executar(acao: (deps: Deps, guardianId: string) => Promise<unknown>): Promise<Resposta> {
  const { deps, responsavel } = await exigirResponsavel("/trocas");
  try {
    await acao(deps, responsavel.id);
    return { ok: true };
  } catch (e) {
    if (e instanceof DomainError && e.code === "status_invalido") return { ok: false, conflito: e.details ?? {} };
    if (e instanceof DomainError && e.code === "nao_encontrado") return { ok: false, erro: "Esse pedido não existe mais." };
    console.error(e);
    return { ok: false, erro: "Não conseguimos salvar agora. Tente de novo daqui a pouco." };
  } finally {
    refresh();
  }
}

// O dia vem do formulário: vazio ou inválido vira "sem dia"
const dia = (valor?: string) => (valor && isIsoDate(valor) ? valor : undefined);

export async function combinarEAprovar(redemptionId: string, diaCombinado?: string): Promise<Resposta> {
  return executar((deps, guardianId) => decideRedemption(deps, { guardianId, redemptionId, approve: true, scheduledFor: dia(diaCombinado) }));
}

export async function agoraNao(redemptionId: string): Promise<Resposta> {
  return executar((deps, guardianId) => decideRedemption(deps, { guardianId, redemptionId, approve: false }));
}

export async function mudarDia(redemptionId: string, diaCombinado?: string): Promise<Resposta> {
  return executar((deps, guardianId) => rescheduleRedemption(deps, { guardianId, redemptionId, scheduledFor: dia(diaCombinado) }));
}

export async function marcarComoRealizada(redemptionId: string): Promise<Resposta> {
  return executar((deps, guardianId) => completeRedemption(deps, { guardianId, redemptionId }));
}
