import { PreferenciasDaCrianca } from '@/infra/preferencias-da-crianca';
import { useCriancaDaSessao } from '@/infra/sessao';
import { TarefaScreen } from '@/modules/tarefa';
import { TemaDaNavegacao } from '@/shared/components/tema-da-navegacao';

export default function Tarefa() {
  const childId = useCriancaDaSessao();
  return (
    <PreferenciasDaCrianca childId={childId}>
      <TemaDaNavegacao><TarefaScreen /></TemaDaNavegacao>
    </PreferenciasDaCrianca>
  );
}
