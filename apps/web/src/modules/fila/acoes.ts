"use server";

import { refresh } from "next/cache";
import { approveCompletion, approveEach, DomainError, reviewTogether, undoApproval, type Autonomy } from "@taskbot/domain";
import { exigirResponsavel, type Deps } from "@/infra/container";
import type { Falha, Lote } from "./mensagens";

type Resposta<T = void> = { falha: Falha } | { falha?: undefined; dados: T };

async function executar<T>(acao: (deps: Deps, guardianId: string) => Promise<T>): Promise<Resposta<T>> {
  const { deps, responsavel } = await exigirResponsavel("/fila");
  try {
    return { dados: await acao(deps, responsavel.id) };
  } catch (e) {
    if (e instanceof DomainError && (e.code === "status_invalido" || e.code === "acao_nao_permitida")) {
      return { falha: { codigo: e.code, detalhes: e.details } };
    }
    console.error(e);
    return { falha: { codigo: "indisponivel" } };
  } finally {
    refresh();
  }
}

export async function aprovar(id: string, autonomia: Autonomy): Promise<Resposta> {
  return executar(async (deps, guardianId) => {
    await approveCompletion(deps, { guardianId, completionId: id, autonomy: autonomia });
  });
}

export async function aprovarSelecionadas(itens: { id: string; autonomia: Autonomy; pediuAjuda: boolean }[]): Promise<Resposta<Lote>> {
  return executar(async (deps, guardianId) => {
    const lote = await approveEach(deps, {
      guardianId,
      items: itens.map((i) => ({ completionId: i.id, autonomy: i.autonomia, helpRequested: i.pediuAjuda })),
    });
    return { aprovadas: lote.approved.length, decididas: lote.alreadyDecided.map((d) => ({ id: d.occurrenceId, detalhes: d.details })) };
  });
}

export async function revisarJuntos(id: string): Promise<Resposta> {
  return executar(async (deps, guardianId) => {
    await reviewTogether(deps, { guardianId, completionId: id });
  });
}

export async function desfazerAprovacao(id: string): Promise<Resposta> {
  return executar(async (deps, guardianId) => {
    await undoApproval(deps, { guardianId, completionId: id });
  });
}
