import { getWeekBoard } from '@taskbot/domain';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/shared/constants/theme';
import { container, DEMO_FAMILY_ID } from '@/infra/container';
import { useAsync } from '@/infra/use-async';

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** Painel da semana: feito, aguardando e pendente por filho e por dia. */
export function PainelScreen() {
  const semana = useAsync(() => getWeekBoard(container.deps, { familyId: DEMO_FAMILY_ID }));

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title">Como está a semana</ThemedText>
          {semana?.map((filho) => (
            <ThemedView key={filho.childId} type="backgroundElement" style={styles.card}>
              <ThemedText type="subtitle">{filho.name}</ThemedText>
              {filho.days.map((d, i) => (
                <ThemedText key={d.date} type="small">
                  {DIAS[i]}: {d.feito} feito · {d.aguardando} aguardando · {d.pendente} pendente · {d.naoRealizada} não realizada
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
  card: { padding: Spacing.three, gap: Spacing.one, borderRadius: 12 },
});
