import { sounds, type SoundName } from '@taskbot/design-tokens';
import { soundsEnabled, type AccessibilityPreferences, type InterfaceMode } from '@taskbot/domain';

/** Figma, Movimento e som: cada som vale para um ou os dois modos, e nenhum toca com baixo estímulo ou volume zero. */
export function volumeDoSom(som: SoundName, preferencias: AccessibilityPreferences, modo: InterfaceMode): number {
  return soundsEnabled(preferencias) && sounds[som][modo] ? preferencias.soundVolume : 0;
}
