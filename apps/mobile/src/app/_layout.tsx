import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { clienteDeConsultas } from '@/infra/consultas';
import { AvisosDaSessao } from '@/infra/avisos-da-crianca';
import { ProvedorDeSessao, useSessao } from '@/infra/sessao';
import { TemaDaNavegacao } from '@/shared/components/tema-da-navegacao';
import { fontesDoApp } from '@/shared/fontes';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  return (
    <GestureHandlerRootView style={styles.raiz}>
      <QueryClientProvider client={clienteDeConsultas}>
        <ProvedorDeSessao>
          <AvisosDaSessao>
            <Rotas />
          </AvisosDaSessao>
        </ProvedorDeSessao>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ raiz: { flex: 1 } });

/**
 * Guarda de rota por papel (ADR-003): cada grupo só existe para o seu papel. O banco confere de
 * novo pela RLS, então a guarda é para a navegação, não a única defesa.
 */
function Rotas() {
  const [fontesProntas, erroNasFontes] = useFonts(fontesDoApp);
  const { papel } = useSessao();
  // A splash fica até as fontes e a sessão chegarem. Se uma fonte falhar, o texto cai na do sistema.
  // Na área da criança, o layout do grupo segura a tela até o perfil dela chegar.
  const pronto = (fontesProntas || !!erroNasFontes) && papel.tipo !== 'carregando';

  useEffect(() => {
    if (pronto) void SplashScreen.hideAsync();
  }, [pronto]);

  if (!pronto) return null;
  return (
    <TemaDaNavegacao>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={papel.tipo === 'crianca'}>
          <Stack.Screen name="(crianca)" />
          <Stack.Screen name="escolher" />
          <Stack.Screen name="tarefa" />
        </Stack.Protected>
        <Stack.Protected guard={papel.tipo === 'responsavel'}>
          <Stack.Screen name="(pais)" />
        </Stack.Protected>
        <Stack.Protected guard={papel.tipo === 'nenhum'}>
          <Stack.Screen name="(acesso)" />
        </Stack.Protected>
      </Stack>
    </TemaDaNavegacao>
  );
}
