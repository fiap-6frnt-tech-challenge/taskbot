"use server";

import { revalidatePath } from "next/cache";
import { advanceStep, chooseOption, requestHelp, resumeTask, startTask, submitTask } from "@taskbot/domain";
import { exigirCrianca } from "@/infra/crianca";

export type AcaoDaTarefa = "comecar" | "passo" | "terminar" | "continuar" | "ajuda" | "escolher";
const ACOES: readonly AcaoDaTarefa[] = ["comecar", "passo", "terminar", "continuar", "ajuda", "escolher"];

export interface Resultado {
  erro?: string;
}

const FALHOU = "Não deu certo agora. Tente de novo daqui a pouco.";

/**
 * Um passo da tarefa guiada. `numero` é o passo que a tela mostrava (contra dois cliques no mesmo
 * passo) ou a opção escolhida. As regras e as recusas vêm do domínio; o banco confere de novo.
 */
export async function agir(taskId: string, date: string, acao: AcaoDaTarefa, numero: number): Promise<Resultado> {
  if (typeof taskId !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !ACOES.includes(acao) || !Number.isInteger(numero) || numero < 0) {
    return { erro: FALHOU };
  }
  const { deps, childId } = await exigirCrianca();
  const tarefa = { childId, taskId, date };
  try {
    if (acao === "comecar") await startTask(deps, tarefa);
    else if (acao === "passo") await advanceStep(deps, { ...tarefa, expectedStep: numero });
    else if (acao === "terminar") await submitTask(deps, tarefa);
    else if (acao === "continuar") await resumeTask(deps, tarefa);
    else if (acao === "ajuda") await requestHelp(deps, tarefa);
    else if (numero <= 2) await chooseOption(deps, { ...tarefa, choice: numero as 0 | 1 | 2 });
    else return { erro: FALHOU };
  } catch {
    return { erro: FALHOU };
  }
  revalidatePath(`/tarefa/${taskId}`);
  revalidatePath("/meu-dia");
  return {};
}

/** "Pedir ajuda" fora de uma tarefa: avisa os responsáveis. Pedir ajuda nunca tira peças. */
export async function pedirAjuda(): Promise<Resultado> {
  const { deps, childId } = await exigirCrianca();
  try {
    await requestHelp(deps, { childId });
    return {};
  } catch {
    return { erro: FALHOU };
  }
}
