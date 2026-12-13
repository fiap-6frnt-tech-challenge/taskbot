import type { TodayItem } from '@taskbot/domain';
import type { StatusTarefa } from '@taskbot/ui-native';

import { plural } from '@/shared/textos';

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const diaCurto = (iso: string) => DIAS[new Date(`${iso}T12:00:00Z`).getUTCDay()]!;
const PERIODOS = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' } as const;

export const statusDaLinha = (item: TodayItem): StatusTarefa => (item.situation === 'pausada' && item.helpRequested ? 'pausada_ajuda' : item.situation);

export function detalheDaLinha(item: TodayItem, hoje: string) {
  const { task } = item;
  return [
    item.date !== hoje ? `Adiada de ${diaCurto(item.date)}` : null,
    task.choices ? (item.choice ? `Escolheu ${item.choice.title}` : 'Eu escolho · ainda não escolheu') : null,
    task.time ?? null,
    PERIODOS[task.period],
    task.confirmation === 'automatica' ? 'Automática' : 'Responsável confirma',
  ]
    .filter(Boolean)
    .join(' · ');
}

export const textoDoStatus = (item: TodayItem) => (item.postponedTo ? `Adiada para ${diaCurto(item.postponedTo)}` : undefined);

export function textoDoDominio(dominio: { own: number; total: number } | null) {
  if (!dominio) return 'Ainda sem tarefas nas últimas 4 semanas';
  return `${dominio.own} de ${dominio.total} ${plural(dominio.total, 'vez', 'vezes')} por conta própria`;
}
