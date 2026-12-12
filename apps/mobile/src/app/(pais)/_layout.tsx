import { PREFERENCIAS_PADRAO, ProvedorDePreferencias } from '@taskbot/ui-native';

import { useSessao } from '@/infra/sessao';
import { useTempoRealDaFamilia } from '@/infra/tempo-real';
import { useAlertas } from '@/modules/alertas';
import { useFila } from '@/modules/fila';
import AppTabs from '@/shared/components/app-tabs';
import { TemaDaNavegacao } from '@/shared/components/tema-da-navegacao';

export const unstable_settings = { initialRouteName: 'painel' };

export default function LayoutDosPais() {
  const { papel } = useSessao();
  if (papel.tipo !== 'responsavel') return null;
  // A área dos responsáveis não usa as preferências de acessibilidade da criança
  return (
    <ProvedorDePreferencias valor={PREFERENCIAS_PADRAO}>
      <TemaDaNavegacao>
        <Abas familyId={papel.familyId} />
      </TemaDaNavegacao>
    </ProvedorDePreferencias>
  );
}

function Abas({ familyId }: { familyId: string }) {
  useTempoRealDaFamilia(familyId);
  const naFila = useFila(familyId).data?.awaiting.length ?? 0;
  const naoVistos = useAlertas(familyId).data?.alertas.filter((a) => !a.readAt).length ?? 0;
  return (
    <AppTabs
      abas={[
        { name: 'painel', href: '/painel', rotulo: 'Painel', icone: require('@/assets/images/tabIcons/painel.png') },
        { name: 'fila', href: '/fila', rotulo: 'Fila', icone: require('@/assets/images/tabIcons/fila.png'), contador: naFila },
        { name: 'alertas', href: '/alertas', rotulo: 'Alertas', icone: require('@/assets/images/tabIcons/alertas.png'), contador: naoVistos },
      ]}
    />
  );
}
