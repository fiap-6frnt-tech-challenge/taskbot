export type UiMode = "atelie" | "laboratorio" | "pais";

/** Fontes por área (todas no Google Fonts, exceto OpenDyslexic). */
export const fontFamilies: Record<UiMode, { title: string; body: string }> = {
  atelie: { title: "Baloo 2", body: "Nunito" },
  laboratorio: { title: "Space Grotesk", body: "Outfit" },
  pais: { title: "Inter", body: "Inter" },
};

export const accessibleFonts = {
  leitura_facilitada: "Atkinson Hyperlegible",
  dislexia: "OpenDyslexic",
} as const;

/** 4 níveis de fonte, multiplicando a escala do sistema (rem no web, fontScale no mobile). */
export const fontScaleSteps = { 1: 1, 2: 1.125, 3: 1.25, 4: 1.5 } as const;

/** Tamanhos base em px (1rem = 16px). */
export const fontSizes = {
  legenda: 13,
  corpo: 16,
  corpoGrande: 18,
  titulo3: 20,
  titulo2: 24,
  titulo1: 32,
} as const;
