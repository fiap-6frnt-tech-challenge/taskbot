import { getMyDay, type AccessibilityPreferences, type ChildId, type InterfaceMode } from '@taskbot/domain';
import { ProvedorDePreferencias, type Preferencias } from '@taskbot/ui-native';
import { useEffect, useState, type ReactNode } from 'react';

import { container } from './container';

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

/**
 * Aplica as preferências guardadas no perfil da criança. Elas ficam no banco (ou nos dados de
 * demonstração), não só na memória: trocar a fonte do sistema recria a tela do Android e o app
 * recarrega (Spike C). `onPronto` avisa quando o perfil chegou, ou falhou, para soltar a splash.
 */
export function PreferenciasDaCrianca({ childId, onPronto, children }: { childId: ChildId; onPronto?: () => void; children: ReactNode }) {
  const [valor, setValor] = useState<Preferencias | undefined>();

  useEffect(() => {
    let vivo = true;
    // getMyDay devolve o perfil e a área (Ateliê ou Laboratório) já resolvida pela idade
    getMyDay(container.deps, { childId })
      .then((dia) => {
        if (vivo) setValor(preferenciasDoPerfil(dia.child.preferences, dia.mode));
      })
      // Sem o perfil (sem internet, por exemplo), valem as preferências padrão
      .catch(() => undefined)
      .finally(() => {
        if (vivo) onPronto?.();
      });
    return () => {
      vivo = false;
    };
  }, [childId, onPronto]);

  return <ProvedorDePreferencias valor={valor}>{children}</ProvedorDePreferencias>;
}
