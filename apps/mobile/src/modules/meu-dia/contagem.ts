import type { MyDay } from '@taskbot/domain';

/** Tarefas exibidas no dia, independentemente do estado de conclusão. */
export function contarTarefasDoDia(dia: Pick<MyDay, 'periods'>): number {
  return Object.values(dia.periods).reduce((total, itens) => total + itens.length, 0);
}
