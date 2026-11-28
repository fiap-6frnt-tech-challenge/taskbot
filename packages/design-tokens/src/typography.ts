export type UiMode = "atelie" | "laboratorio" | "pais";

export const fontFamilies: Record<UiMode, { title: string; body: string }> = {
  atelie: { title: "Baloo 2", body: "Nunito" },
  laboratorio: { title: "Space Grotesk", body: "Outfit" },
  pais: { title: "Inter", body: "Inter" },
};

/** OpenDyslexic não está no Google Fonts: carregar o arquivo local; sem ele, vale Atkinson. */
export const accessibleFonts = {
  leitura_facilitada: "Atkinson Hyperlegible",
  dislexia: "OpenDyslexic",
} as const;

export type ReadingFont = keyof typeof accessibleFonts;

/** Multiplica a entrelinha e a escala de espaço. */
export const readingSpacing: Record<"padrao" | ReadingFont, number> = {
  padrao: 1,
  leitura_facilitada: 1.12,
  dislexia: 1.22,
};

/** Níveis A, A+, A++ e A+++, somados à escala do sistema. */
export const fontScaleSteps = { 1: 1, 2: 1.125, 3: 1.25, 4: 1.4 } as const;

export const minTextSize = 13;

export type TypeRole =
  | "display"
  | "tituloTarefa"
  | "titulo1"
  | "titulo2"
  | "rotulo"
  | "botao"
  | "botaoGrande"
  | "carimbo"
  | "corpo"
  | "corpoForte"
  | "etiqueta"
  | "legenda"
  | "sobrelinha";

export interface TypeStyle {
  family: "title" | "body";
  /** px no nível A */
  size: number;
  weight: number;
  lineHeight: number;
  /** em */
  letterSpacing?: number;
}

/** Estilos de texto do Figma. Cada área só tem os papéis que usa. */
export const typeScale: Record<UiMode, Partial<Record<TypeRole, TypeStyle>>> = {
  atelie: {
    display: { family: "title", size: 38, weight: 800, lineHeight: 1.1 },
    tituloTarefa: { family: "title", size: 36, weight: 800, lineHeight: 1.05 },
    titulo1: { family: "title", size: 28, weight: 800, lineHeight: 1.15 },
    titulo2: { family: "title", size: 20, weight: 800, lineHeight: 1.15 },
    botao: { family: "title", size: 17, weight: 800, lineHeight: 1.2 },
    botaoGrande: { family: "title", size: 22, weight: 800, lineHeight: 1.2 },
    carimbo: { family: "title", size: 18, weight: 800, lineHeight: 1.2 },
    corpo: { family: "body", size: 16, weight: 400, lineHeight: 1.5 },
    corpoForte: { family: "body", size: 16, weight: 700, lineHeight: 1.5 },
    etiqueta: { family: "body", size: 14, weight: 800, lineHeight: 1.3 },
    legenda: { family: "body", size: 14, weight: 600, lineHeight: 1.4 },
  },
  laboratorio: {
    display: { family: "title", size: 32, weight: 700, lineHeight: 1.15 },
    titulo1: { family: "title", size: 26, weight: 700, lineHeight: 1.15 },
    titulo2: { family: "title", size: 20, weight: 700, lineHeight: 1.2 },
    rotulo: { family: "title", size: 15, weight: 500, lineHeight: 1.2 },
    carimbo: { family: "title", size: 13, weight: 700, lineHeight: 1.2 },
    corpo: { family: "body", size: 16, weight: 400, lineHeight: 1.5 },
    corpoForte: { family: "body", size: 16, weight: 600, lineHeight: 1.5 },
    etiqueta: { family: "body", size: 13, weight: 600, lineHeight: 1.3 },
    legenda: { family: "body", size: 13, weight: 400, lineHeight: 1.4 },
  },
  pais: {
    display: { family: "title", size: 32, weight: 700, lineHeight: 1.15 },
    titulo2: { family: "title", size: 20, weight: 700, lineHeight: 1.2 }, // "Pais/Título" no Figma
    corpo: { family: "body", size: 16, weight: 400, lineHeight: 1.5 },
    corpoForte: { family: "body", size: 16, weight: 600, lineHeight: 1.5 },
    legenda: { family: "body", size: 13, weight: 400, lineHeight: 1.4 },
    sobrelinha: { family: "body", size: 12, weight: 700, lineHeight: 1.3, letterSpacing: 0.1 },
  },
};

export const readingTypeScale: Record<ReadingFont, Partial<Record<TypeRole, TypeStyle>>> = {
  leitura_facilitada: {
    titulo1: { family: "title", size: 24, weight: 700, lineHeight: 1.3 },
    corpo: { family: "body", size: 16, weight: 400, lineHeight: 1.68 },
    corpoForte: { family: "body", size: 16, weight: 700, lineHeight: 1.68 },
  },
  dislexia: {
    corpo: { family: "body", size: 16, weight: 400, lineHeight: 1.83 },
  },
};
