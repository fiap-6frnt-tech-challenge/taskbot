import { createContext, useContext, useMemo, type ReactNode } from "react";
import { resolveColors, type ColorScheme, type ReadingFont, type SemanticColors, type UiMode } from "@taskbot/design-tokens";

export type NivelFonte = 1 | 2 | 3 | 4;

export interface Preferencias {
  modo: UiMode;
  tema: ColorScheme;
  contraste: "padrao" | "alto";
  fonte: "padrao" | ReadingFont;
  /** A, A+, A++ e A+++: multiplica o tamanho do token; a escala do sistema entra por cima. */
  nivelFonte: NivelFonte;
  baixoEstimulo: boolean;
}

const padrao: Preferencias = {
  modo: "atelie",
  tema: "claro",
  contraste: "padrao",
  fonte: "padrao",
  nivelFonte: 1,
  baixoEstimulo: false,
};

const Contexto = createContext<Preferencias>(padrao);

/** No app, os valores vêm do perfil da criança; no Storybook, da barra de ferramentas. */
export function ProvedorDePreferencias({ valor, children }: { valor?: Partial<Preferencias>; children: ReactNode }) {
  const preferencias = useMemo(() => ({ ...padrao, ...valor }), [valor]);
  return <Contexto.Provider value={preferencias}>{children}</Contexto.Provider>;
}

export function usePreferencias(): Preferencias {
  return useContext(Contexto);
}

/** Cores resolvidas para o tema e o contraste atuais (equivale às variáveis CSS da web). */
export function useTokens(): SemanticColors {
  const { tema, contraste } = usePreferencias();
  return useMemo(() => resolveColors(tema, contraste), [tema, contraste]);
}
