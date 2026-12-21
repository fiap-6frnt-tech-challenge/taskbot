import { sounds, type SoundName } from '@taskbot/design-tokens';
import { DEFAULT_PREFERENCES } from '@taskbot/domain';
import { describe, expect, it } from 'vitest';

import { volumeDoSom } from '../src/infra/regras-de-som';

const TODOS = Object.keys(sounds) as SoundName[];

describe('volumeDoSom', () => {
  it('toca no volume da criança os sons do modo dela', () => {
    expect(TODOS.map((som) => volumeDoSom(som, DEFAULT_PREFERENCES, 'atelie'))).toEqual(TODOS.map(() => 0.6));
    expect(volumeDoSom('bipeAprovado', { ...DEFAULT_PREFERENCES, soundVolume: 0.3 }, 'laboratorio')).toBe(0.3);
  });

  it('no Laboratório, só o clique e o bipe de aprovação', () => {
    const tocam = TODOS.filter((som) => volumeDoSom(som, DEFAULT_PREFERENCES, 'laboratorio') > 0);
    expect(tocam).toEqual(['clique', 'bipeAprovado']);
  });

  it('nenhum som com baixo estímulo, sons desligados ou volume zero', () => {
    const silencios = [
      { ...DEFAULT_PREFERENCES, lowStimulus: true },
      { ...DEFAULT_PREFERENCES, soundsEnabled: false },
      { ...DEFAULT_PREFERENCES, soundVolume: 0 },
    ];
    for (const preferencias of silencios) {
      for (const modo of ['atelie', 'laboratorio'] as const) {
        expect(TODOS.map((som) => volumeDoSom(som, preferencias, modo))).toEqual(TODOS.map(() => 0));
      }
    }
  });
});
