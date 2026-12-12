import { subscribeToFamilyChanges } from '@taskbot/supabase-adapter';
import { useEffect } from 'react';

import { chaveDaFamilia, clienteDeConsultas } from './consultas';
import { container } from './container';

// No modo demonstração não há tempo real: as ações da própria tela invalidam o cache
export function useTempoRealDaFamilia(familyId: string) {
  useEffect(() => {
    const { cliente } = container;
    if (!cliente) return;
    // Uma rajada (aprovação em lote) vira uma recarga só
    let espera: ReturnType<typeof setTimeout> | undefined;
    const invalidar = () => {
      clearTimeout(espera);
      espera = setTimeout(() => void clienteDeConsultas.invalidateQueries({ queryKey: chaveDaFamilia(familyId) }), 300);
    };
    const parar = subscribeToFamilyChanges(cliente, familyId, ['alerts', 'task_completions'], invalidar, (erro) => console.warn(erro));
    return () => {
      clearTimeout(espera);
      parar();
    };
  }, [familyId]);
}
