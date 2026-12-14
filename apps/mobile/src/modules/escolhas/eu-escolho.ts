import type { MyDayItem, Skill } from '@taskbot/domain';

/** "Eu escolho" que ainda não começou: abre a tela de escolha, onde dá para escolher ou trocar a opção. */
export function aindaEscolhe(item: Pick<MyDayItem, 'task' | 'occurrence'>): boolean {
  return !!item.task.choices && (item.occurrence?.status ?? 'a_fazer') === 'a_fazer';
}

export const PECA_CRESCE: Record<Skill, string> = {
  organizacao: 'faz a Hélice crescer',
  autocuidado: 'faz os Braços crescerem',
  estudos: 'faz a Antena crescer',
  casa: 'faz o Coração do peito crescer',
};
