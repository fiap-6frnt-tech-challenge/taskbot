import { PreferenciasDaCrianca } from '@/infra/preferencias-da-crianca';
import { useCriancaDaSessao } from '@/infra/sessao';
import { EscolherScreen } from '@/modules/escolhas';
import { TemaDaNavegacao } from '@/shared/components/tema-da-navegacao';

export default function Escolher() {
  const childId = useCriancaDaSessao();
  return (
    <PreferenciasDaCrianca childId={childId}>
      <TemaDaNavegacao><EscolherScreen /></TemaDaNavegacao>
    </PreferenciasDaCrianca>
  );
}
