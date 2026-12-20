"use server";

import { refresh } from "next/cache";
import { archiveReward, createReward, DomainError, updateReward } from "@taskbot/domain";
import { exigirResponsavel, type Deps } from "@/infra/container";
import { traduzirErros, type ErrosDaExperiencia } from "./textos";

export interface Resposta {
  erro?: string;
  erros?: ErrosDaExperiencia;
}

async function executar(acao: (deps: Deps, guardianId: string) => Promise<unknown>): Promise<Resposta> {
  const { deps, responsavel } = await exigirResponsavel("/recompensas");
  try {
    await acao(deps, responsavel.id);
    refresh();
    return {};
  } catch (e) {
    if (e instanceof DomainError && e.code === "dados_invalidos") return { erros: traduzirErros(e.details) };
    if (e instanceof DomainError && e.code === "nao_encontrado") {
      refresh();
      return { erro: "Essa experiência não está mais na lista." };
    }
    console.error(e);
    return { erro: "Não conseguimos salvar agora. Tente de novo daqui a pouco." };
  }
}

function ler(form: FormData) {
  const custo = String(form.get("custo") ?? "").trim();
  return {
    title: String(form.get("titulo") ?? ""),
    icon: String(form.get("icone") ?? "estrela"),
    // Vazio ou texto vira NaN, e o domínio devolve o erro do campo
    cost: custo === "" ? Number.NaN : Number(custo),
    familySeal: form.get("selo") === "on",
  };
}

export async function salvarExperiencia(rewardId: string | undefined, form: FormData): Promise<Resposta> {
  return executar((deps, guardianId) =>
    rewardId ? updateReward(deps, { guardianId, rewardId, ...ler(form) }) : createReward(deps, { guardianId, ...ler(form) }),
  );
}

export async function removerExperiencia(rewardId: string): Promise<Resposta> {
  return executar((deps, guardianId) => archiveReward(deps, { guardianId, rewardId }));
}
