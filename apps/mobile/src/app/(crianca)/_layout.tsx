import { PreferenciasDaCrianca, useMeuDia } from '@/infra/preferencias-da-crianca';
import { useSessao } from '@/infra/sessao';
import { contarTarefasDoDia } from '@/modules/meu-dia';
import AppTabs, { type Aba } from '@/shared/components/app-tabs';
import { TemaDaNavegacao } from '@/shared/components/tema-da-navegacao';

/** Área da criança: as preferências do perfil valem em todas as telas do grupo. */
export default function LayoutDaCrianca() {
  const { papel } = useSessao();
  // Ao sair do perfil, a guarda tira o grupo; até lá, nada de tela sem criança
  if (papel.tipo !== 'crianca') return null;
  return (
    <PreferenciasDaCrianca childId={papel.childId}>
      <TemaDaNavegacao>
        <AbasDaCrianca childId={papel.childId} />
      </TemaDaNavegacao>
    </PreferenciasDaCrianca>
  );
}

// A Oficina entra como aba no S3-09.
function AbasDaCrianca({ childId }: { childId: string }) {
  const { data: dia } = useMeuDia(childId);
  const abas: Aba[] = [{
    name: 'index',
    href: '/',
    rotulo: 'Meu dia',
    icone: require('@/assets/images/tabIcons/home.png'),
    contador: dia ? contarTarefasDoDia(dia) : undefined,
  }, {
    name: 'loja',
    href: '/loja',
    rotulo: 'Loja',
    // Figma: presente no Ateliê, ingresso no Laboratório
    icone: dia?.mode === 'laboratorio' ? require('@/assets/images/tabIcons/loja-laboratorio.png') : require('@/assets/images/tabIcons/loja.png'),
  }];
  return <AppTabs abas={abas} />;
}
