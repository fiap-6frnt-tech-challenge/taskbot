import { createContext, useContext, useState, type ReactNode } from 'react';
import { ProvedorDePreferencias, type Preferencias } from '@taskbot/ui-native';

/** SPIKE C — no app real as preferências vêm do perfil da criança (S3-10). */
type Ajuste = (mudanca: Partial<Preferencias>) => void;

const AjusteContexto = createContext<{ valor: Partial<Preferencias>; ajustar: Ajuste }>({ valor: {}, ajustar: () => {} });

export function SpikePreferencias({ children }: { children: ReactNode }) {
  const [valor, setValor] = useState<Partial<Preferencias>>({ modo: 'atelie', nivelFonte: 1, fonte: 'padrao' });
  const ajustar: Ajuste = (mudanca) => setValor((atual) => ({ ...atual, ...mudanca }));
  return (
    <AjusteContexto.Provider value={{ valor, ajustar }}>
      <ProvedorDePreferencias valor={valor}>{children}</ProvedorDePreferencias>
    </AjusteContexto.Provider>
  );
}

export function useAjustePreferencias() {
  return useContext(AjusteContexto);
}
