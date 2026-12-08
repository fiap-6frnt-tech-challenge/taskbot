import { useSessao } from '@/infra/sessao';
import AppTabs, { type Aba } from '@/shared/components/app-tabs';

// Fila e Alertas entram como abas no S2-04
const ABAS: Aba[] = [{ name: 'painel', href: '/painel', rotulo: 'Painel', icone: require('@/assets/images/tabIcons/painel.png') }];

/** Área dos pais: só com a sessão do responsável. */
export default function LayoutDosPais() {
  const { papel } = useSessao();
  if (papel.tipo !== 'responsavel') return null;
  return <AppTabs abas={ABAS} />;
}
