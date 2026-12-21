import type { SoundName } from '@taskbot/design-tokens';
import { SomDoToque } from '@taskbot/ui-native';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react';

import { useMeuDiaDaSessao } from './preferencias-da-crianca';
import { volumeDoSom } from './regras-de-som';

const ARQUIVOS: Record<SoundName, number> = {
  clique: require('@/assets/audio/clique.wav'),
  encaixe: require('@/assets/audio/encaixe.wav'),
  bipeAprovado: require('@/assets/audio/bipe-aprovado.wav'),
  melodiaNivel: require('@/assets/audio/melodia-nivel.wav'),
  sinalAjuda: require('@/assets/audio/sinal-ajuda.wav'),
  sinoTemporizador: require('@/assets/audio/sino.wav'),
};

const Contexto = createContext<(som: SoundName) => void>(() => undefined);

function tocarNoPlayer(player: AudioPlayer, volume: number) {
  player.volume = volume;
  void player.seekTo(0).then(() => player.play()).catch(() => undefined);
}

/**
 * Os 6 sons do Figma (Movimento e som), menos de 1 s cada, no volume escolhido para a criança.
 * Cada um tem um aviso visual equivalente na tela que o toca. Fora da sessão da criança, nada toca.
 * Os players nascem num efeito: no Expo web, a renderização no servidor não tem `Audio`.
 */
export function ProvedorDeSons({ children }: { children: ReactNode }) {
  const dia = useMeuDiaDaSessao();
  const players = useRef<Partial<Record<SoundName, AudioPlayer>>>({});

  useEffect(() => {
    const criados = Object.fromEntries(Object.entries(ARQUIVOS).map(([som, arquivo]) => [som, createAudioPlayer(arquivo)]));
    players.current = criados;
    return () => {
      players.current = {};
      Object.values(criados).forEach((player) => player.remove());
    };
  }, []);

  const tocar = useCallback((som: SoundName) => {
    const player = players.current[som];
    if (!dia || !player) return;
    const volume = volumeDoSom(som, dia.child.preferences, dia.mode);
    if (volume > 0) tocarNoPlayer(player, volume);
  }, [dia]);
  const tocarClique = useCallback(() => tocar('clique'), [tocar]);

  return (
    <Contexto.Provider value={tocar}>
      <SomDoToque.Provider value={tocarClique}>{children}</SomDoToque.Provider>
    </Contexto.Provider>
  );
}

export function useSom() {
  return useContext(Contexto);
}
