import { dailySummary, DomainError, listAlerts } from '@taskbot/domain';
import { useQuery } from '@tanstack/react-query';

import { chaveDaFamilia } from '@/infra/consultas';
import { container } from '@/infra/container';

async function carregar(familyId: string) {
  const { deps } = container;
  const [familia, criancas, alertas] = await Promise.all([deps.families.findById(familyId), deps.children.listByFamily(familyId), listAlerts(deps, familyId)]);
  if (!familia) throw new DomainError('nao_encontrado', 'Família não encontrada');
  const hoje = deps.clock.today(familia.timezone);
  const resumo = await dailySummary(deps, familyId, hoje);
  return { fuso: familia.timezone, hoje, nomes: new Map(criancas.map((c) => [c.id, c.name])), alertas, resumo };
}

export const chaveDosAlertas = (familyId: string) => [...chaveDaFamilia(familyId), 'alertas'] as const;

export function useAlertas(familyId: string) {
  return useQuery({ queryKey: chaveDosAlertas(familyId), queryFn: () => carregar(familyId) });
}
