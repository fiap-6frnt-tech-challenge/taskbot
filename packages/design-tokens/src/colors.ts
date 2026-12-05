/** Paleta "Laboratório aurora": coleção "Cor" do Figma, modos Claro e Escuro. */
export type ColorScheme = "claro" | "escuro";

export interface SemanticColors {
  fundo: string;
  superficie: string;
  superficie2: string;
  texto: string;
  textoSuave: string;
  borda: string;
  marca: string;
  sobreMarca: string;
  marcaSuave: string;
  marcaProfunda: string;
  feito: string;
  feitoSuave: string;
  aguardando: string;
  aguardandoSuave: string;
  ajuda: string;
  ajudaSuave: string;
  peca: string;
  pecaSuave: string;
  trilho: string;
  iconeTraco: string;
  iconeDestaque: string;
  iconePreenchimento: string;
  foco: string;
  /** Erro de formulário e de aviso. Só aparece nos componentes do Figma, não na página Cores. */
  erro: string;
  erroSuave: string;
}

export const colors: Record<ColorScheme, SemanticColors> = {
  claro: {
    fundo: "#F6F3FF",
    superficie: "#FFFFFF",
    superficie2: "#F1EDFF",
    texto: "#272343",
    textoSuave: "#5E5A7A",
    borda: "#E4DDFB",
    marca: "#5B4BDB",
    sobreMarca: "#FFFFFF",
    marcaSuave: "#E4DDFB",
    marcaProfunda: "#3D2FAE",
    feito: "#0B7078",
    feitoSuave: "#D8F6F6",
    aguardando: "#8A5A12",
    aguardandoSuave: "#FFEFD6",
    ajuda: "#B13E77",
    ajudaSuave: "#FCE2EF",
    peca: "#92357C",
    pecaSuave: "#FAD4E6",
    trilho: "#ECE8FB",
    iconeTraco: "#272343",
    iconeDestaque: "#F7A8CC",
    iconePreenchimento: "#FFFFFF",
    foco: "#0B7078",
    erro: "#B42318",
    erroSuave: "#FDECEA",
  },
  escuro: {
    fundo: "#17142A",
    superficie: "#221E3A",
    superficie2: "#2C2750",
    texto: "#F1EEFF",
    textoSuave: "#B4AED6",
    borda: "#352F57",
    marca: "#9D8CFF",
    sobreMarca: "#17142A",
    marcaSuave: "#2E2752",
    marcaProfunda: "#6E5DE0",
    feito: "#4FD8E0",
    feitoSuave: "#123A40",
    aguardando: "#FFC074",
    aguardandoSuave: "#3A2B17",
    ajuda: "#FF8DC4",
    ajudaSuave: "#3E1F33",
    peca: "#FF8DC4",
    pecaSuave: "#3E1F33",
    trilho: "#2E2950",
    iconeTraco: "#ECE8FF",
    iconeDestaque: "#FF8DC4",
    iconePreenchimento: "#9D8CFF",
    foco: "#4FD8E0",
    erro: "#FF9C8F",
    erroSuave: "#3F1D1A",
  },
};

/** Variável do Figma e nome CSS do protótipo (code syntax) de cada cor. */
export const figmaColorNames: Record<keyof SemanticColors, { variable: string; codeSyntax: string }> = {
  fundo: { variable: "fundo/pagina", codeSyntax: "--bg" },
  superficie: { variable: "fundo/superficie", codeSyntax: "--surface" },
  superficie2: { variable: "fundo/superficie-2", codeSyntax: "--surface-2" },
  texto: { variable: "texto/principal", codeSyntax: "--ink" },
  textoSuave: { variable: "texto/suave", codeSyntax: "--muted" },
  borda: { variable: "borda/linha", codeSyntax: "--line" },
  marca: { variable: "marca/principal", codeSyntax: "--brand" },
  sobreMarca: { variable: "marca/sobre-principal", codeSyntax: "--brand-ink" },
  marcaSuave: { variable: "marca/suave", codeSyntax: "--brand-soft" },
  marcaProfunda: { variable: "marca/profunda", codeSyntax: "--brand-deep" },
  feito: { variable: "status/feito", codeSyntax: "--ok" },
  feitoSuave: { variable: "status/feito-suave", codeSyntax: "--ok-soft" },
  aguardando: { variable: "status/aguardando", codeSyntax: "--wait" },
  aguardandoSuave: { variable: "status/aguardando-suave", codeSyntax: "--wait-soft" },
  ajuda: { variable: "status/ajuda", codeSyntax: "--help" },
  ajudaSuave: { variable: "status/ajuda-suave", codeSyntax: "--help-soft" },
  peca: { variable: "peca/principal", codeSyntax: "--peca" },
  pecaSuave: { variable: "peca/suave", codeSyntax: "--peca-soft" },
  trilho: { variable: "progresso/trilho", codeSyntax: "--track" },
  iconeTraco: { variable: "icone/traco", codeSyntax: "--ico-ink" },
  iconeDestaque: { variable: "icone/destaque", codeSyntax: "--ico-ac" },
  iconePreenchimento: { variable: "icone/preenchimento", codeSyntax: "--f-lav" },
  foco: { variable: "foco/anel", codeSyntax: "--focus" },
  erro: { variable: "— (cor fixa nos componentes)", codeSyntax: "--error" },
  erroSuave: { variable: "— (cor fixa nos componentes)", codeSyntax: "--error-soft" },
};

/**
 * Alto contraste. O Figma define só fundo, texto e marca; superfícies, texto suave, bordas e
 * traço de ícone usam a cor do texto ("reforça bordas e texto").
 */
export const highContrast: Record<ColorScheme, Partial<SemanticColors>> = {
  claro: {
    fundo: "#FFFFFF",
    superficie: "#FFFFFF",
    superficie2: "#FFFFFF",
    texto: "#000000",
    textoSuave: "#000000",
    borda: "#000000",
    marca: "#2A1C9E",
    sobreMarca: "#FFFFFF",
    iconeTraco: "#000000",
  },
  escuro: {
    fundo: "#000000",
    superficie: "#000000",
    superficie2: "#000000",
    texto: "#FFFFFF",
    textoSuave: "#FFFFFF",
    borda: "#FFFFFF",
    marca: "#C6BCFF",
    sobreMarca: "#000000",
    iconeTraco: "#FFFFFF",
  },
};

export function resolveColors(scheme: ColorScheme, contrast: "padrao" | "alto" = "padrao"): SemanticColors {
  return contrast === "alto" ? { ...colors[scheme], ...highContrast[scheme] } : colors[scheme];
}

export type SkillColorKey = "estudos" | "organizacao" | "autocuidado" | "casa";

/** A cor forte é para traço e ilustração, não para texto. */
export const skillColors: Record<ColorScheme, Record<SkillColorKey, { forte: string; suave: string }>> = {
  claro: {
    estudos: { forte: "#7B6CF6", suave: "#E4DDFB" },
    organizacao: { forte: "#1FA8B3", suave: "#C9F1F1" },
    autocuidado: { forte: "#DE5C9B", suave: "#FAD4E6" },
    casa: { forte: "#E0922F", suave: "#FFE5C2" },
  },
  escuro: {
    estudos: { forte: "#9D8CFF", suave: "#2E2752" },
    organizacao: { forte: "#4FD8E0", suave: "#123B41" },
    autocuidado: { forte: "#FF8DC4", suave: "#3E1F33" },
    casa: { forte: "#FFC074", suave: "#3D2C18" },
  },
};
