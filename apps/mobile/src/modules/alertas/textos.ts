import { toIsoDate, type Alert, type DailySummary } from '@taskbot/domain';
import type { NomeIcone } from '@taskbot/ui-native';

import { hora, plural } from '@/shared/textos';

const texto = (valor: unknown) => (typeof valor === 'string' && valor ? valor : undefined);
const numero = (valor: unknown) => (typeof valor === 'number' ? valor : undefined);

export interface TextoDoAlerta {
  icone: NomeIcone;
  titulo: string;
  detalhe?: string;
}

export function textoDoAlerta(alerta: Alert, nomes: Map<string, string>): TextoDoAlerta {
  const nome = (alerta.childId && nomes.get(alerta.childId)) || 'A criança';
  const { data } = alerta;
  const titulo = texto(data.titulo);
  switch (alerta.kind) {
    case 'ajuda': {
      const etapa = numero(data.etapa);
      const etapas = numero(data.etapas);
      return {
        icone: 'ajuda',
        titulo: titulo ? `${nome} pediu ajuda em "${titulo}"` : `${nome} pediu ajuda`,
        detalhe: etapa !== undefined && etapas ? `Etapa ${Math.min(etapa + 1, etapas)} de ${etapas}` : titulo ? undefined : 'Fora de uma tarefa',
      };
    }
    case 'aguardando':
      return { icone: 'check', titulo: titulo ? `${titulo} aguarda confirmação` : 'Uma tarefa aguarda confirmação', detalhe: nome };
    case 'troca': {
      const custo = numero(data.custo);
      return {
        icone: 'presente',
        titulo: titulo ? `${nome} pediu uma troca: ${titulo}` : `${nome} pediu uma troca`,
        detalhe: [custo !== undefined ? `${custo} ${plural(custo, 'peça', 'peças')}` : null, 'aguardando você'].filter(Boolean).join(' · '),
      };
    }
    case 'agenda': {
      const horario = texto(data.horario)?.slice(0, 5);
      return {
        icone: 'escola',
        titulo: titulo ? `${titulo} amanhã` : 'Compromisso da escola amanhã',
        detalhe: [`Agenda escolar · ${nome}`, horario].filter(Boolean).join(' · '),
      };
    }
  }
}

export function quando(data: Date, hoje: string, fuso: string) {
  const dia = toIsoDate(data, fuso);
  if (dia === hoje) return hora(data, fuso);
  return `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}

export function linhasDoResumo(resumo: DailySummary, nomes: Map<string, string>): string[] {
  const { completed, awaiting, redemptions, help } = resumo;
  const pendencias = [
    awaiting ? `${awaiting} ${plural(awaiting, 'tarefa aguarda', 'tarefas aguardam')} confirmação` : null,
    redemptions ? `${redemptions} ${plural(redemptions, 'pedido de troca aguarda', 'pedidos de troca aguardam')} você` : null,
  ].filter(Boolean);
  return [
    completed ? `${completed} ${plural(completed, 'tarefa feita', 'tarefas feitas')} hoje.` : 'Nenhuma tarefa feita hoje ainda.',
    pendencias.length ? `${pendencias.join(' e ')}.` : 'Nada esperando você agora.',
    ...(help ? [`${help} ${plural(help, 'pedido', 'pedidos')} de ajuda hoje.`] : []),
    ...resumo.tomorrowEvents.map((e) => `Amanhã: ${e.title}${nomes.has(e.childId) ? ` de ${nomes.get(e.childId)}` : ''}${e.time ? ` (${e.time.slice(0, 5)})` : ''}.`),
  ];
}
