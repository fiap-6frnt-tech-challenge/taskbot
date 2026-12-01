import { getMyDay, type DayPeriod } from '@taskbot/domain';
import { radius, touchTarget } from '@taskbot/design-tokens';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/shared/constants/theme';
import { useTheme } from '@/shared/hooks/use-theme';
import { container, DEMO_CHILD_ID } from '@/infra/container';
import { useAsync } from '@/infra/use-async';

const PERIODOS: Record<DayPeriod, string> = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };

/** Meu dia: linha do tempo manhã/tarde/noite com uma atividade em destaque. */
export function MeuDiaScreen() {
  const dia = useAsync(() => getMyDay(container.deps, { childId: DEMO_CHILD_ID }));
  const theme = useTheme();
  if (!dia) return <ThemedView style={styles.container} />;
  const modo = dia.mode;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title">Hoje, {dia.child.name}</ThemedText>
          {container.demo && <ThemedText type="small">Modo demonstração</ThemedText>}

          {dia.highlight && (
            <ThemedView type="backgroundElement" style={[styles.card, { borderRadius: radius[modo].card }]}>
              <ThemedText type="small">Agora</ThemedText>
              <ThemedText type="subtitle">{dia.highlight.task.title}</ThemedText>
              <Pressable
                accessibilityRole="button"
                style={[
                  styles.button,
                  { minHeight: touchTarget[modo], borderRadius: radius[modo].buttonLarge, backgroundColor: theme.primary },
                ]}>
                <ThemedText type="smallBold" themeColor="onPrimary">
                  Começar
                </ThemedText>
              </Pressable>
            </ThemedView>
          )}

          {(Object.keys(PERIODOS) as DayPeriod[]).map((periodo) => (
            <ThemedView key={periodo} style={styles.section}>
              <ThemedText type="subtitle">{PERIODOS[periodo]}</ThemedText>
              {dia.periods[periodo].map(({ task, completion }) => (
                <ThemedText key={task.id}>
                  {task.time ? `${task.time} · ` : ''}
                  {task.title}
                  {completion?.status === 'aprovada' ? ' ✓' : ''}
                </ThemedText>
              ))}
            </ThemedView>
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingBottom: BottomTabInset },
  content: { padding: Spacing.three, gap: Spacing.three, maxWidth: MaxContentWidth, width: '100%', alignSelf: 'center' },
  card: { padding: Spacing.three, gap: Spacing.two },
  section: { gap: Spacing.one },
  button: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.three },
});
