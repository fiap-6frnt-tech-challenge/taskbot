export type FontScale = 1 | 2 | 3 | 4;
export type Contrast = "padrao" | "alto";
export type Theme = "claro" | "escuro" | "sistema";
export type FontFamily = "padrao" | "leitura_facilitada" | "dislexia";
export type Complexity = "simples" | "padrao";

/** Preferências de acessibilidade por criança, definidas pelo responsável. */
export interface AccessibilityPreferences {
  fontScale: FontScale;
  contrast: Contrast;
  theme: Theme;
  fontFamily: FontFamily;
  complexity: Complexity;
  /** Desliga animações e sons. */
  lowStimulus: boolean;
  soundsEnabled: boolean;
  /** 0 a 1 */
  soundVolume: number;
}

export const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  fontScale: 1,
  contrast: "padrao",
  theme: "sistema",
  fontFamily: "padrao",
  complexity: "padrao",
  lowStimulus: false,
  soundsEnabled: true,
  soundVolume: 0.6,
};

/** Animações só rodam se nem o perfil nem o sistema pedirem movimento reduzido. */
export function animationsEnabled(prefs: AccessibilityPreferences, systemReducedMotion: boolean): boolean {
  return !prefs.lowStimulus && !systemReducedMotion;
}

export function soundsEnabled(prefs: AccessibilityPreferences): boolean {
  return !prefs.lowStimulus && prefs.soundsEnabled && prefs.soundVolume > 0;
}
