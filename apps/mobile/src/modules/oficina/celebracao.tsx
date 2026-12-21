import { getCelebration, ledgerKey, markAchievementSeen, soundsEnabled, type EarnedAchievement } from '@taskbot/domain';
import { animations } from '@taskbot/design-tokens';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useRouter } from 'expo-router';
import {
  Botao, Carimbo, Dialogo, Icone, ICONES_DAS_PECAS, PECAS_RARAS, Texto, useCoresDeHabilidade, usePreferencias, useTokens,
  type NomeIcone,
} from '@taskbot/ui-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { armazenamento } from '@/infra/armazenamento';
import { useAvisosDaCrianca } from '@/infra/avisos-da-crianca';
import { chaveDaOficina } from '@/infra/consultas';
import { container } from '@/infra/container';
import { useMeuDia } from '@/infra/preferencias-da-crianca';
import { useTempoRealDaOficina } from '@/infra/tempo-real';
import { nomeDaConquista } from './textos';

const ENCAIXE_MS = animations.pecaEncaixando.durationMs as number;
const FAISCAS_MS = animations.subidaDeNivel.durationMs as number;
const BRILHO_MS = animations.brilhoCheck.durationMs as number;
const nativo = Platform.OS !== 'web';

const chaveDosBonus = (childId: string) => `taskbot:bonus-celebrados:${childId}`;

function bonusCelebrados(childId: string): string[] {
  try {
    return JSON.parse(armazenamento?.getItem(chaveDosBonus(childId)) ?? '[]') as string[];
  } catch {
    return [];
  }
}

function iconeDaConquista(conquista: EarnedAchievement): NomeIcone {
  if (conquista.kind === 'nivel') return ICONES_DAS_PECAS[conquista.skill];
  if (conquista.kind === 'rara') return PECAS_RARAS[conquista.piece].icone;
  return 'familia';
}

export function Celebracao({ childId }: { childId: string }) {
  const { modo } = usePreferencias();
  const atelie = modo === 'atelie';
  const router = useRouter();
  const consultas = useQueryClient();
  const { avisar } = useAvisosDaCrianca();
  const { data: dia } = useMeuDia(childId);
  const melodia = useAudioPlayer(require('@/assets/audio/melodia-nivel.wav'));
  const chave = [...chaveDaOficina(childId), 'celebracao'];
  const { data } = useQuery({ queryKey: chave, queryFn: () => getCelebration(container.deps, { childId }) });
  const [lista, setLista] = useState<EarnedAchievement[]>([]);
  const celebradas = useRef(new Set<string>());

  useTempoRealDaOficina(dia?.child.familyId, childId);

  const tocar = useCallback((player: AudioPlayer) => {
    const config = dia?.child.preferences;
    if (!atelie || !config || !soundsEnabled(config)) return;
    player.volume = Math.max(0, Math.min(1, config.soundVolume));
    void player.seekTo(0).then(() => player.play()).catch(() => undefined);
  }, [atelie, dia?.child.preferences]);

  useEffect(() => {
    if (!data) return;
    const novas = data.achievements.filter((a) => !celebradas.current.has(a.key));
    if (novas.length > 0) {
      novas.forEach((a) => celebradas.current.add(a.key));
      setLista((atuais) => [...atuais, ...novas]);
      void markAchievementSeen(container.deps, { childId, keys: novas.map((a) => a.key) })
        .then(() => consultas.invalidateQueries({ queryKey: chaveDaOficina(childId) }))
        .catch(() => undefined);
      tocar(melodia);
    }
    const vistos = bonusCelebrados(childId);
    const bonus = data.bonuses.filter((b) => !vistos.includes(ledgerKey(b)));
    if (bonus.length > 0) {
      armazenamento?.setItem(chaveDosBonus(childId), JSON.stringify([...vistos, ...bonus.map(ledgerKey)].slice(-20)));
      bonus.forEach((b) => avisar({ tipo: 'sucesso', texto: `Bônus de constância: +${b.amount} peças` }));
    }
  }, [data, childId, consultas, tocar, melodia, avisar]);

  const fechar = () => setLista([]);
  const varias = lista.length > 1;
  const primeira = lista[0];
  const titulo = atelie
    ? varias ? `Seu robô ganhou ${lista.length} conquistas!` : 'Seu robô ganhou uma conquista!'
    : varias ? `${lista.length} conquistas desbloqueadas` : 'Conquista desbloqueada';

  return (
    <Dialogo aberto={!!primeira} onFechar={fechar} titulo={titulo} sobrelinha={varias ? 'Conquistas novas' : 'Conquista nova'}
      ilustracao={primeira && <Encaixe icone={iconeDaConquista(primeira)} />}
      acoes={primeira && (
        <>
          <Botao onPress={() => { fechar(); router.push('/oficina'); }}>{atelie ? 'Ver na Oficina' : 'Ver habilidades'}</Botao>
          <Botao estilo="fantasma" onPress={fechar}>Continuar</Botao>
        </>
      )}>
      {lista.map((conquista) => (
        <Texto key={conquista.key} papel="corpoForte" style={atelie && styles.centro}>{nomeDaConquista(conquista, atelie ? 'atelie' : 'laboratorio')}</Texto>
      ))}
      <Texto cor="textoSuave" style={atelie && styles.centro}>Nenhuma conquista se perde: ela fica guardada para sempre.</Texto>
    </Dialogo>
  );
}

function Encaixe({ icone }: { icone: NomeIcone }) {
  const { modo, animar } = usePreferencias();
  const cores = useTokens();
  const ciano = useCoresDeHabilidade().organizacao.forte;
  const atelie = modo === 'atelie';
  const [encaixe] = useState(() => new Animated.Value(animar ? 0 : 1));
  const [faiscas] = useState(() => new Animated.Value(animar ? 0 : 1));
  const [brilho] = useState(() => new Animated.Value(animar ? 0 : 0.2));

  useEffect(() => {
    if (!animar) return;
    if (atelie) {
      Animated.parallel([
        Animated.timing(encaixe, { toValue: 1, duration: ENCAIXE_MS, easing: Easing.out(Easing.back(1.8)), useNativeDriver: nativo }),
        Animated.timing(faiscas, { toValue: 1, duration: FAISCAS_MS, easing: Easing.out(Easing.quad), useNativeDriver: nativo }),
      ]).start();
      return;
    }
    // 2 pulsos em 1,6 s: menos de 3 por segundo
    const pulso = BRILHO_MS / 4;
    Animated.sequence([
      Animated.timing(brilho, { toValue: 0.45, duration: pulso, useNativeDriver: nativo }),
      Animated.timing(brilho, { toValue: 0.15, duration: pulso, useNativeDriver: nativo }),
      Animated.timing(brilho, { toValue: 0.45, duration: pulso, useNativeDriver: nativo }),
      Animated.timing(brilho, { toValue: 0.2, duration: pulso, useNativeDriver: nativo }),
    ]).start();
  }, [animar, atelie, encaixe, faiscas, brilho]);

  if (!atelie) {
    return (
      <View style={styles.palco} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Animated.View style={[styles.halo, { backgroundColor: ciano, opacity: brilho }]} />
        <Icone nome={icone} tamanho={88} />
        <View style={styles.carimbo}><Carimbo tipo="desbloqueado" /></View>
      </View>
    );
  }
  const giro = faiscas.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });
  return (
    <View style={styles.palco} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {animar && [styles.faiscaA, styles.faiscaB, styles.faiscaC, styles.faiscaD].map((posicao, i) => (
        <Animated.View key={i} style={[styles.faisca, posicao, { opacity: faiscas, transform: [{ rotate: giro }] }]}>
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5Z" fill={ciano} stroke={cores.iconeTraco} strokeWidth={1.5} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      ))}
      <Animated.View style={{
        opacity: encaixe.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
        transform: [{ translateY: encaixe.interpolate({ inputRange: [0, 1], outputRange: [-28, 0] }) }],
      }}>
        <Icone nome={icone} tamanho={96} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { textAlign: 'center' },
  palco: { width: 160, height: 140, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  halo: { position: 'absolute', width: 120, height: 120, borderRadius: 60 },
  carimbo: { position: 'absolute', bottom: -6 },
  faisca: { position: 'absolute' },
  faiscaA: { top: 6, left: 18 },
  faiscaB: { top: 14, right: 14 },
  faiscaC: { bottom: 14, left: 10 },
  faiscaD: { bottom: 8, right: 22 },
});
