import { getConfirmationQueue } from '@taskbot/domain';
import { useQuery } from '@tanstack/react-query';

import { chaveDaFamilia } from '@/infra/consultas';
import { container } from '@/infra/container';

export const chaveDaFila = (familyId: string) => [...chaveDaFamilia(familyId), 'fila'] as const;

export function useFila(familyId: string) {
  return useQuery({ queryKey: chaveDaFila(familyId), queryFn: () => getConfirmationQueue(container.deps, { familyId }) });
}
