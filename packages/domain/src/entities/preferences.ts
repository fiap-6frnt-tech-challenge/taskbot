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

/** Preferências da área dos pais, por responsável: interface, complexidade e sons são só da criança. */
export type GuardianPreferences = Pick<AccessibilityPreferences, "fontScale" | "contrast" | "theme" | "fontFamily" | "lowStimulus">;

export const DEFAULT_GUARDIAN_PREFERENCES: GuardianPreferences = {
  fontScale: 1,
  contrast: "padrao",
  theme: "sistema",
  fontFamily: "padrao",
  lowStimulus: false,
};

const ALLOWED: { [K in keyof AccessibilityPreferences]: (v: unknown) => boolean } = {
  fontScale: (v) => [1, 2, 3, 4].includes(v as number),
  contrast: (v) => v === "padrao" || v === "alto",
  theme: (v) => v === "claro" || v === "escuro" || v === "sistema",
  fontFamily: (v) => v === "padrao" || v === "leitura_facilitada" || v === "dislexia",
  complexity: (v) => v === "simples" || v === "padrao",
  lowStimulus: (v) => typeof v === "boolean",
  soundsEnabled: (v) => typeof v === "boolean",
  soundVolume: (v) => typeof v === "number" && v >= 0 && v <= 1,
};

/** Campo → mensagem, para cada valor fora das opções. Vazio quando está tudo certo. */
export function preferenceErrors(changes: Partial<AccessibilityPreferences>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [key, value] of Object.entries(changes)) {
    if (!Object.hasOwn(ALLOWED, key)) errors[key] = "Preferência desconhecida";
    else if (!ALLOWED[key as keyof AccessibilityPreferences](value)) errors[key] = "Escolha uma das opções";
  }
  return errors;
}

/** Animações só rodam se nem o perfil nem o sistema pedirem movimento reduzido. */
export function animationsEnabled(prefs: AccessibilityPreferences, systemReducedMotion: boolean): boolean {
  return !prefs.lowStimulus && !systemReducedMotion;
}

/** Com baixo estímulo não há som (ADR-002), seja qual for a escolha de sons, que volta quando ele desliga. */
export function soundsEnabled(prefs: AccessibilityPreferences): boolean {
  return !prefs.lowStimulus && prefs.soundsEnabled && prefs.soundVolume > 0;
}
