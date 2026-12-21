import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps, type TabListProps } from 'expo-router/ui';
import { Texto, useTokens } from '@taskbot/ui-native';
import { pillRadius, radius, spacing } from '@taskbot/design-tokens';
import { Pressable, View, StyleSheet, useWindowDimensions, type PressableProps } from 'react-native';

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
              <Aba contador={aba.contador}>{aba.rotulo}</Aba>
            </TabTrigger>
          ))}
        </ListaDeAbas>
      </TabList>
      {/* A barra fica no fluxo, acima da tela: por cima, ela cobria o topo (avatar, "Entregar para a criança") */}
      <TabSlot style={{ flex: 1 }} />
    </Tabs>
  );
}

function Aba({ children, isFocused, contador, ...props }: TabTriggerSlotProps & { contador?: number }) {
  const cores = useTokens();
  const estreita = useWindowDimensions().width < LARGURA_ESTREITA;
  // O tipo de ref do TabTrigger não bate com o do Pressable no Expo SDK 58
  return (
    <Pressable
      {...(props as PressableProps)}
      accessibilityRole="tab"
      aria-selected={!!isFocused}
      style={[styles.aba, estreita && styles.abaEstreita, { backgroundColor: isFocused ? cores.marcaSuave : 'transparent' }]}>
      <Texto papel="legenda" cor={isFocused ? 'texto' : 'textoSuave'}>
        {children}
      </Texto>
      {!!contador && (
        <View style={[styles.contador, { backgroundColor: cores.marca }]}>
          <Texto papel="legenda" cor="sobreMarca">
            {contador}
          </Texto>
        </View>
      )}
    </Pressable>
  );
}

function ListaDeAbas(props: TabListProps) {
  const cores = useTokens();
  const estreita = useWindowDimensions().width < LARGURA_ESTREITA;
  return (
    <View {...props} accessibilityRole="tablist" style={[styles.lista, { backgroundColor: cores.fundo }]}>
      <View style={[styles.barra, estreita && styles.barraEstreita, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
        <Texto papel="corpoForte" style={styles.marca}>
          TaskBot
        </Texto>
        {props.children}
      </View>
    </View>
  );
}

const LARGURA_ESTREITA = 480;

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
    flexWrap: 'wrap',
    alignItems: 'center',
    flexGrow: 1,
    flexShrink: 1,
    gap: spacing[2],
    maxWidth: LARGURA_MAXIMA,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[8],
    borderWidth: 1,
    borderRadius: radius.pais.card,
  },
  barraEstreita: { paddingHorizontal: spacing[3] },
  marca: { marginRight: 'auto' },
  aba: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], minHeight: 48, paddingHorizontal: spacing[4], borderRadius: pillRadius },
  abaEstreita: { paddingHorizontal: spacing[3] },
  contador: { minWidth: 22, alignItems: 'center', paddingHorizontal: 6, borderRadius: pillRadius },
});
