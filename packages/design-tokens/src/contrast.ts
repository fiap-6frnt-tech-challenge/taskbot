import type { SemanticColors } from "./colors";

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminância relativa (WCAG 2.x) de uma cor #RRGGBB. */
export function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Cor inválida: ${hex}`);
  const [r = 0, g = 0, b = 0] = match.slice(1).map((part) => channel(parseInt(part, 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export interface ContrastPair {
  label: string;
  foreground: keyof SemanticColors;
  background: keyof SemanticColors;
  /** 4,5 para texto; 3 para foco (WCAG AA). */
  minimum: number;
}

/** Pares da tabela de contraste do Figma, mais texto suave e marca. */
export const contrastPairs: ContrastPair[] = [
  { label: "Texto principal / fundo", foreground: "texto", background: "fundo", minimum: 4.5 },
  { label: "Texto suave / superfície", foreground: "textoSuave", background: "superficie", minimum: 4.5 },
  { label: "Texto suave / fundo", foreground: "textoSuave", background: "fundo", minimum: 4.5 },
  { label: "Texto sobre botão primário", foreground: "sobreMarca", background: "marca", minimum: 4.5 },
  { label: "Marca / superfície", foreground: "marca", background: "superficie", minimum: 4.5 },
  { label: "Feito / feito suave", foreground: "feito", background: "feitoSuave", minimum: 4.5 },
  { label: "Aguardando / aguardando suave", foreground: "aguardando", background: "aguardandoSuave", minimum: 4.5 },
  { label: "Ajuda / ajuda suave", foreground: "ajuda", background: "ajudaSuave", minimum: 4.5 },
  { label: "Peça / peça suave", foreground: "peca", background: "pecaSuave", minimum: 4.5 },
  { label: "Erro / superfície", foreground: "erro", background: "superficie", minimum: 4.5 },
  { label: "Erro / erro suave", foreground: "erro", background: "erroSuave", minimum: 4.5 },
  { label: "Anel de foco / fundo", foreground: "foco", background: "fundo", minimum: 3 },
];
