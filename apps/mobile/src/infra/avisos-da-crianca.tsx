import { useQuery, useQueryClient } from '@tanstack/react-query';
import { subscribeToFamilyChanges } from '@taskbot/supabase-adapter';
import { AreaDeAvisos, Aviso } from '@taskbot/ui-native';
import type { TaskOccurrence } from '@taskbot/domain';
import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { container } from './container';
import { avisosDeDecisoes, FILA_VAZIA, atualizarFila, type AvisoDaCrianca, type FilaDeAvisos } from './fila-de-avisos';
import { useSessao } from './sessao';
import { useSom } from './sons';

type ContextoDeAvisos = {
  fila: FilaDeAvisos;
  definirFoco: (ativo: boolean) => void;
  fechar: (id: string) => void;
  avisar: (aviso: Omit<AvisoDaCrianca, 'id'>) => void;
};

const Contexto = createContext<ContextoDeAvisos | null>(null);
const chaveDasOcorrencias = (childId: string) => ['avisos-da-crianca', childId, 'ocorrencias'] as const;

/** Uma fila por sessão de criança, sem compartilhar avisos entre perfis. */
export function AvisosDaSessao({ children }: { children: ReactNode }) {
  const { papel } = useSessao();
  const childId = papel.tipo === 'crianca' ? papel.childId : undefined;
  return <ProvedorDeAvisos key={childId ?? 'sem-crianca'} childId={childId}>{children}</ProvedorDeAvisos>;
}

function ProvedorDeAvisos({ childId, children }: { childId?: string; children: ReactNode }) {
  const consultas = useQueryClient();
  const [fila, dispatch] = useReducer(atualizarFila, FILA_VAZIA);
  const anteriores = useRef<TaskOccurrence[] | undefined>(undefined);
  const sequencia = useRef(0);
  const tocar = useSom();
  const avisar = useCallback((aviso: Omit<AvisoDaCrianca, 'id'>) => {
    if (aviso.som) tocar(aviso.som);
    dispatch({ tipo: 'receber', avisos: [{ ...aviso, id: String(++sequencia.current) }] });
  }, [tocar]);
  const { data: perfil } = useQuery({
    queryKey: ['avisos-da-crianca', childId, 'perfil'],
    queryFn: () => container.deps.children.findById(childId!),
    enabled: !!childId,
  });
  const { data: ocorrencias } = useQuery({
    queryKey: chaveDasOcorrencias(childId ?? ''),
    queryFn: () => container.deps.occurrences.listByChild(childId!),
    enabled: !!childId,
    // Também recupera mudanças que aconteceram durante uma desconexão do Realtime.
    refetchInterval: 15000,
  });

  useEffect(() => {
    if (!childId || !perfil || !container.cliente) return;
    return subscribeToFamilyChanges(container.cliente, perfil.familyId, ['task_completions'], () => {
      void consultas.invalidateQueries({ queryKey: chaveDasOcorrencias(childId) });
    });
  }, [childId, consultas, perfil]);

  useEffect(() => {
    if (!ocorrencias) return;
    const antes = anteriores.current;
    anteriores.current = ocorrencias;
    // A primeira leitura é a referência: ela não reapresenta aprovações antigas.
    if (!antes) return;
    const mensagens = avisosDeDecisoes(antes, ocorrencias);
    mensagens.forEach(avisar);
  }, [avisar, ocorrencias]);

  const definirFoco = useCallback((ativo: boolean) => dispatch({ tipo: 'foco', ativo }), []);
  const fechar = useCallback((id: string) => dispatch({ tipo: 'fechar', id }), []);
  const valor = useMemo(() => ({ fila, definirFoco, fechar, avisar }), [fila, definirFoco, fechar, avisar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAvisosDaCrianca() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('Avisos da criança sem provedor');
  return contexto;
}

/** Só a tela ativa exibe o primeiro aviso; os demais aguardam a vez. */
export function AvisosDaCrianca() {
  const { fila, fechar } = useAvisosDaCrianca();
  const [telaAtiva, setTelaAtiva] = useState(false);
  useFocusEffect(useCallback(() => {
    setTelaAtiva(true);
    return () => setTelaAtiva(false);
  }, []));
  const aviso = fila.avisos[0];
  if (!telaAtiva || fila.emFoco || !aviso) return null;
  return (
    <View pointerEvents="box-none" style={styles.area}>
      <AreaDeAvisos>
        <Aviso key={aviso.id} tipo={aviso.tipo} onFechar={() => fechar(aviso.id)}>{aviso.texto}</Aviso>
      </AreaDeAvisos>
    </View>
  );
}

const styles = StyleSheet.create({
  // O aviso fica acima do botão flutuante de ajuda.
  area: { ...StyleSheet.absoluteFill, bottom: 80 },
});
