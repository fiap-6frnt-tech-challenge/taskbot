import type { SoundName } from '@taskbot/design-tokens';
import type { TaskOccurrence } from '@taskbot/domain';
import type { TipoAviso } from '@taskbot/ui-native';

/** O som, quando houver, toca junto: o aviso é o equivalente visual dele. */
export type AvisoDaCrianca = { id: string; texto: string; tipo: TipoAviso; som?: SoundName };
export type FilaDeAvisos = { emFoco: boolean; avisos: AvisoDaCrianca[] };

export type AcaoDaFila =
  | { tipo: 'foco'; ativo: boolean }
  | { tipo: 'receber'; avisos: AvisoDaCrianca[] }
  | { tipo: 'fechar'; id: string };

export const FILA_VAZIA: FilaDeAvisos = { emFoco: false, avisos: [] };

/** Os avisos ficam na ordem de chegada, inclusive aquele que estava visível ao entrar em foco. */
export function atualizarFila(fila: FilaDeAvisos, acao: AcaoDaFila): FilaDeAvisos {
  if (acao.tipo === 'foco') return { ...fila, emFoco: acao.ativo };
  if (acao.tipo === 'receber') return { ...fila, avisos: [...fila.avisos, ...acao.avisos] };
  // Um timer antigo não pode fechar um aviso diferente nem consumir a fila durante o foco.
  if (fila.emFoco || fila.avisos[0]?.id !== acao.id) return fila;
  return { ...fila, avisos: fila.avisos.slice(1) };
}

/** Mensagens para a própria criança sobre decisões novas do responsável. */
export function avisosDeDecisoes(
  anteriores: readonly TaskOccurrence[],
  atuais: readonly TaskOccurrence[],
): Omit<AvisoDaCrianca, 'id'>[] {
  const porId = new Map(anteriores.map((ocorrencia) => [ocorrencia.id, ocorrencia]));
  return atuais.flatMap<Omit<AvisoDaCrianca, 'id'>>((ocorrencia) => {
    const anterior = porId.get(ocorrencia.id);
    if (!anterior || anterior.status === ocorrencia.status) return [];
    if (ocorrencia.status === 'feita' && ocorrencia.approvedBy) {
      return [{ tipo: 'sucesso' as const, texto: `${ocorrencia.title}: tarefa aprovada!`, som: 'bipeAprovado' as const }];
    }
    if (ocorrencia.status === 'em_revisao') {
      return [{ tipo: 'informacao' as const, texto: `${ocorrencia.title}: seu responsável quer ver com você.` }];
    }
    return [];
  });
}
