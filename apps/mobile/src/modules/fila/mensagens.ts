import { conflictFrom, DomainError } from '@taskbot/domain';
import type { TipoAviso } from '@taskbot/ui-native';

import { horaComH } from '@/shared/textos';

export interface Mensagem {
  tipo: TipoAviso;
  texto: string;
}

export const INDISPONIVEL = 'Não conseguimos falar com o servidor agora. Nada se perdeu: tente de novo daqui a pouco.';

export function textoDoConflito(titulo: string, detalhes: Record<string, unknown> | undefined, fuso: string): string {
  const conflito = conflictFrom(detalhes);
  if (!conflito) return `${titulo}: outro responsável decidiu antes.`;
  const quando = horaComH(conflito.at, fuso);
  if (conflito.status === 'feita') return `${titulo}: já aprovada por ${conflito.by} às ${quando}.`;
  if (conflito.status === 'em_revisao') return `${titulo}: ${conflito.by} pediu para revisar juntos às ${quando}.`;
  if (conflito.status === 'aguardando') return `${titulo}: ${conflito.by} desfez a aprovação às ${quando}.`;
  return `${titulo}: ${conflito.by} mudou esta tarefa às ${quando}.`;
}

const RECUSAS: Record<string, string> = {
  dia_passou: 'o dia dela já passou, então ela só pode ser aprovada.',
  prazo: 'o prazo de 10 minutos para desfazer passou.',
  pecas_reservadas: 'as peças dela estão reservadas num pedido de troca, então a aprovação fica.',
  confirmacao_automatica: 'a confirmação automática não pode ser desfeita.',
};

export function mensagemDoErro(erro: unknown, titulo: string, fuso: string): Mensagem {
  if (erro instanceof DomainError && erro.code === 'status_invalido') return { tipo: 'informacao', texto: textoDoConflito(titulo, erro.details, fuso) };
  if (erro instanceof DomainError && erro.code === 'acao_nao_permitida') {
    // O banco manda `motivo`; o adaptador em memória, `reason`
    const motivo = String(erro.details?.motivo ?? erro.details?.reason ?? '');
    const recusa = RECUSAS[motivo];
    if (recusa) return { tipo: 'informacao', texto: `${titulo}: ${recusa}` };
  }
  return { tipo: 'erro', texto: INDISPONIVEL };
}
