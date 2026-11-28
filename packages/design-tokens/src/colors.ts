/** Paleta "Laboratório aurora" (mesmas variáveis do Figma: Primitivos + Cor claro/escuro). */
export const primitives = {
  lavanda: "#E4DDFB",
  aqua: "#C9F1F1",
  rosa: "#FAD4E6",
  pessego: "#FFE5C2",
  tinta: "#272343",
  noite: "#17142A",
  violeta: "#9D8CFF",
  ciano: "#4FD8E0",
  branco: "#FFFFFF",
  violetaForte: "#7B6CF6",
  aquaForte: "#1FA8B3",
  rosaForte: "#DE5C9B",
  pessegoForte: "#E0922F",
  okClaro: "#0B7078",
  pecaClaro: "#92357C",
} as const;

export type ColorScheme = "claro" | "escuro";

export interface SemanticColors {
  fundo: string;
  superficie: string;
  texto: string;
  textoSuave: string;
  primaria: string;
  destaque: string;
  ok: string;
  peca: string;
  foco: string;
  borda: string;
}

export const colors: Record<ColorScheme, SemanticColors> = {
  claro: {
    fundo: "#F7F5FF",
    superficie: primitives.branco,
    texto: primitives.tinta,
    textoSuave: "#4A4566",
    primaria: primitives.violetaForte,
    destaque: primitives.lavanda,
    ok: primitives.okClaro,
    peca: primitives.pecaClaro,
    foco: primitives.okClaro,
    borda: "#D9D3F2",
  },
  escuro: {
    fundo: primitives.noite,
    superficie: "#221E3A",
    texto: "#F2F0FF",
    textoSuave: "#C4BFE3",
    primaria: primitives.violeta,
    destaque: "#2E2851",
    ok: primitives.ciano,
    peca: "#F49AC8",
    foco: primitives.ciano,
    borda: "#3A3460",
  },
};

/** Cor de cada habilidade: fundo pastel + cor forte (ícones Duotone aurora). */
export const skillColors = {
  estudos: { tile: primitives.lavanda, strong: primitives.violetaForte },
  organizacao: { tile: primitives.aqua, strong: primitives.aquaForte },
  autocuidado: { tile: primitives.rosa, strong: primitives.rosaForte },
  casa: { tile: primitives.pessego, strong: primitives.pessegoForte },
} as const;
