import { getMyDay, type AccessibilityPreferences, type ChildId, type InterfaceMode } from '@taskbot/domain';
import { ProvedorDePreferencias, type Preferencias } from '@taskbot/ui-native';
import { useQuery } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';

import { container } from './container';
import { useSessao } from './sessao';

/** Preferências do perfil (domínio) no formato do Design System (atributos `data-*` da web). */
export function preferenciasDoPerfil(preferencias: AccessibilityPreferences, modo: InterfaceMode): Preferencias {
  return {
    modo,
    tema: preferencias.theme,
    contraste: preferencias.contrast,
    fonte: preferencias.fontFamily,
    nivelFonte: preferencias.fontScale,
    baixoEstimulo: preferencias.lowStimulus,
  };
}

/** Chave do Meu dia no cache: as preferências e a tela Meu dia dividem a mesma busca. */
export function chaveDoMeuDia(childId: ChildId) {
  return ['meu-dia', childId] as const;
}

export function useMeuDia(childId: ChildId) {
  return useQuery({ queryKey: chaveDoMeuDia(childId), queryFn: () => getMyDay(container.deps, { childId }) });
}

/** O Meu dia da criança da sessão, para o que fica acima das rotas (sons e transições). Sem criança, nada. */
export function useMeuDiaDaSessao() {
  const { papel } = useSessao();
  const childId = papel.tipo === 'crianca' ? papel.childId : '';
  return useQuery({ queryKey: chaveDoMeuDia(childId), queryFn: () => getMyDay(container.deps, { childId }), enabled: !!childId }).data;
}

/**
 * Aplica as preferências guardadas no perfil da criança. Elas ficam no banco (ou nos dados de
 * demonstração), não só na memória: trocar a fonte do sistema recria a tela do Android e o app
 * recarrega (Spike C). A tela espera o perfil: sem ele, sairia na área e no tema errados.
 * Se a busca falhar (sem internet, por exemplo), valem as preferências padrão.
 */
export function PreferenciasDaCrianca({ childId, children }: { childId: ChildId; children: ReactNode }) {
  // getMyDay devolve o perfil e a área (Ateliê ou Laboratório) já resolvida pela idade
  const { data: dia, failureCount } = useMeuDia(childId);
  const valor = useMemo(() => dia && preferenciasDoPerfil(dia.child.preferences, dia.mode), [dia]);
  return <ProvedorDePreferencias valor={valor}>{dia || failureCount > 0 ? children : null}</ProvedorDePreferencias>;
}
