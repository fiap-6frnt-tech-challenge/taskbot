import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps, type TabListProps } from 'expo-router/ui';
import { Texto, useTokens } from '@taskbot/ui-native';
import { pillRadius, radius, spacing } from '@taskbot/design-tokens';
import { Pressable, View, StyleSheet, type PressableProps } from 'react-native';

import { LARGURA_MAXIMA } from '@/shared/layout';
import type { Aba as DadosDaAba } from './app-tabs';

/** Na web (Expo), abas JS do Expo Router no topo, com os componentes do Design System. */
export default function AppTabs({ abas }: { abas: DadosDaAba[] }) {
  return (
    <Tabs>
      <TabList asChild>
        <ListaDeAbas>
          {abas.map((aba) => (
            <TabTrigger key={aba.name} name={aba.name} href={aba.href} asChild>
              <Aba>{aba.rotulo}</Aba>
            </TabTrigger>
          ))}
        </ListaDeAbas>
      </TabList>
      {/* A barra fica no fluxo, acima da tela: por cima, ela cobria o topo (avatar, "Entregar para a criança") */}
      <TabSlot style={{ flex: 1 }} />
    </Tabs>
  );
}

function Aba({ children, isFocused, ...props }: TabTriggerSlotProps) {
  const cores = useTokens();
  // O tipo de ref do TabTrigger não bate com o do Pressable no Expo SDK 58
  return (
    <Pressable
      {...(props as PressableProps)}
      accessibilityRole="tab"
      accessibilityState={{ selected: !!isFocused }}
      style={[styles.aba, { backgroundColor: isFocused ? cores.marcaSuave : 'transparent' }]}>
      <Texto papel="legenda" cor={isFocused ? 'texto' : 'textoSuave'}>
        {children}
      </Texto>
    </Pressable>
  );
}

function ListaDeAbas(props: TabListProps) {
  const cores = useTokens();
  return (
    <View {...props} accessibilityRole="tablist" style={styles.lista}>
      <View style={[styles.barra, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
        <Texto papel="corpoForte" style={styles.marca}>
          TaskBot
        </Texto>
        {props.children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lista: {
    width: '100%',
    padding: spacing[4],
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: spacing[2],
    maxWidth: LARGURA_MAXIMA,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[8],
    borderWidth: 1,
    borderRadius: radius.pais.card,
  },
  marca: { marginRight: 'auto' },
  aba: { justifyContent: 'center', minHeight: 48, paddingHorizontal: spacing[4], borderRadius: pillRadius },
});
