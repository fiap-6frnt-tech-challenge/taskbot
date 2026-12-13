import { conflictFrom, type DomainErrorCode } from "@taskbot/domain";
import type { TipoAviso } from "@taskbot/ui";
import { horaCurta, plural } from "@/shared/textos";

export interface Mensagem {
  tipo: TipoAviso;
  texto: string;
}

export interface Falha {
  codigo: DomainErrorCode | "indisponivel";
  detalhes?: Record<string, unknown>;
}

export interface Lote {
  aprovadas: number;
  decididas: { id: string; detalhes: Record<string, unknown> }[];
}

export const INDISPONIVEL: Mensagem = { tipo: "erro", texto: "Não conseguimos salvar agora. Tente de novo daqui a pouco." };

function textoDoConflito(titulo: string, detalhes: Record<string, unknown> | undefined, fuso: string) {
  const conflito = conflictFrom(detalhes);
  if (!conflito) return `${titulo}: outro responsável decidiu antes.`;
  const { by, at, status } = conflito;
  const quando = horaCurta(at, fuso);
  if (status === "feita") return `${titulo}: já aprovada por ${by} às ${quando}.`;
  if (status === "em_revisao") return `${titulo}: ${by} pediu para revisar juntos às ${quando}.`;
  if (status === "aguardando") return `${titulo}: ${by} desfez a aprovação às ${quando}.`;
  return `${titulo}: ${by} mudou esta tarefa às ${quando}.`;
}

const RECUSAS: Record<string, string> = {
  dia_passou: "o dia dela já passou, então ela só pode ser aprovada.",
  prazo: "o prazo de 10 minutos para desfazer passou.",
  pecas_reservadas: "as peças dela estão reservadas num pedido de troca, então a aprovação fica.",
  confirmacao_automatica: "a confirmação automática não pode ser desfeita.",
};

export function mensagemDaFalha({ codigo, detalhes }: Falha, titulo: string, fuso: string): Mensagem {
  if (codigo === "status_invalido") return { tipo: "informacao", texto: textoDoConflito(titulo, detalhes, fuso) };
  // O banco manda `motivo`; o adaptador em memória, `reason`
  const recusa = codigo === "acao_nao_permitida" ? RECUSAS[String(detalhes?.motivo ?? detalhes?.reason)] : undefined;
  return recusa ? { tipo: "informacao", texto: `${titulo}: ${recusa}` } : INDISPONIVEL;
}

export function mensagemDoLote({ aprovadas, decididas }: Lote, tituloDe: (id: string) => string, fuso: string): Mensagem {
  const feitas = aprovadas === 0 ? "Nenhuma tarefa aprovada agora." : `${aprovadas} ${plural(aprovadas, "tarefa aprovada", "tarefas aprovadas")}.`;
  const [primeira, ...outras] = decididas;
  if (!primeira) return { tipo: "sucesso", texto: feitas };
  const conflito =
    outras.length === 0 ? textoDoConflito(tituloDe(primeira.id), primeira.detalhes, fuso) : `${decididas.length} já tinham sido decididas por outro responsável.`;
  return { tipo: "informacao", texto: `${feitas} ${conflito}` };
}
