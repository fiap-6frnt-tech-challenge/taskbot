import { PreferenciasDaCrianca } from '@/infra/preferencias-da-crianca';
import { useSessao } from '@/infra/sessao';
import AppTabs, { type Aba } from '@/shared/components/app-tabs';
import { TemaDaNavegacao } from '@/shared/components/tema-da-navegacao';

// Oficina e Loja entram como abas no S3-09 e no S3-04
const ABAS: Aba[] = [{ name: 'index', href: '/', rotulo: 'Meu dia', icone: require('@/assets/images/tabIcons/home.png') }];

/** Área da criança: as preferências do perfil valem em todas as telas do grupo. */
export default function LayoutDaCrianca() {
  const { papel } = useSessao();
  // Ao sair do perfil, a guarda tira o grupo; até lá, nada de tela sem criança
  if (papel.tipo !== 'crianca') return null;
  return (
    <PreferenciasDaCrianca childId={papel.childId}>
      <TemaDaNavegacao>
        <AppTabs abas={ABAS} />
      </TemaDaNavegacao>
    </PreferenciasDaCrianca>
  );
}
