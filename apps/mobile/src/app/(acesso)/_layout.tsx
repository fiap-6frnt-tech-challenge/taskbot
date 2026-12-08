import { Stack } from 'expo-router';
import { PREFERENCIAS_PADRAO, ProvedorDePreferencias } from '@taskbot/ui-native';

/** Entrar, Quem vai usar? e PIN da criança, nas preferências padrão (ainda não há perfil). */
export default function LayoutDoAcesso() {
  return (
    <ProvedorDePreferencias valor={PREFERENCIAS_PADRAO}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="quem-vai-usar" />
        <Stack.Screen name="entrar" />
        <Stack.Screen name="pin" />
      </Stack>
    </ProvedorDePreferencias>
  );
}
