import { subscribeToFamilyChanges, type FamilyTable } from '@taskbot/supabase-adapter';
import type { QueryKey } from '@tanstack/react-query';
import { useEffect } from 'react';

import { chaveDaFamilia, chaveDaLoja, chaveDaOficina, clienteDeConsultas } from './consultas';
import { container } from './container';

// No modo demonstração não há tempo real: as ações da própria tela invalidam o cache
function assinar(familyId: string, tabelas: FamilyTable[], chave: QueryKey) {
  const { cliente } = container;
  if (!cliente) return undefined;
  // Uma rajada (aprovação em lote) vira uma recarga só
  let espera: ReturnType<typeof setTimeout> | undefined;
  const invalidar = () => {
    clearTimeout(espera);
    espera = setTimeout(() => void clienteDeConsultas.invalidateQueries({ queryKey: chave }), 300);
  };
  const parar = subscribeToFamilyChanges(cliente, familyId, tabelas, invalidar, (erro) => console.warn(erro));
  return () => {
    clearTimeout(espera);
    parar();
  };
}

export function useTempoRealDaFamilia(familyId: string) {
  useEffect(() => assinar(familyId, ['alerts', 'task_completions'], chaveDaFamilia(familyId)), [familyId]);
}

/** A criança recebe só as próprias linhas (RLS): a decisão de um pedido e as tarefas aprovadas mudam a loja. */
export function useTempoRealDaLoja(familyId: string | undefined, childId: string) {
  useEffect(
    () => (familyId ? assinar(familyId, ['redemptions', 'task_completions'], chaveDaLoja(childId)) : undefined),
    [familyId, childId],
  );
}

/** Conquistas chegam com a aprovação de uma tarefa ou com uma troca realizada. */
export function useTempoRealDaOficina(familyId: string | undefined, childId: string) {
  useEffect(
    () => (familyId ? assinar(familyId, ['task_completions', 'redemptions'], chaveDaOficina(childId)) : undefined),
    [familyId, childId],
  );
}
