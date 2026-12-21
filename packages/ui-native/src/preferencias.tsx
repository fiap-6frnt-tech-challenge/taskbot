import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AccessibilityInfo, useColorScheme } from "react-native";
import { resolveColors, skillColors, type ColorScheme, type ReadingFont, type SemanticColors, type SkillColorKey, type UiMode } from "@taskbot/design-tokens";

/** A, A+, A++ e A+++: multiplica o tamanho do token; a escala do sistema entra por cima. */
export type NivelFonte = 1 | 2 | 3 | 4;

/** "sistema" segue o tema do aparelho, como a web sem `data-tema`. */
export type TemaPreferido = ColorScheme | "sistema";

/** Equivalem aos atributos `data-*` da web (DESIGN.md, seção 2). */
export interface Preferencias {
  modo: UiMode;
  tema: TemaPreferido;
  contraste: "padrao" | "alto";
  fonte: "padrao" | ReadingFont;
  nivelFonte: NivelFonte;
  baixoEstimulo: boolean;
}

/** Sem provedor vale a área dos pais, como a web sem `data-modo`. */
export const PREFERENCIAS_PADRAO: Preferencias = {
  modo: "pais",
  tema: "sistema",
  contraste: "padrao",
  fonte: "padrao",
  nivelFonte: 1,
  baixoEstimulo: false,
};

export interface PreferenciasResolvidas extends Preferencias {
  /** Tema efetivo: o escolhido ou, em "sistema", o do aparelho. */
  esquema: ColorScheme;
  /** Falso no baixo estímulo e quando o sistema pede movimento reduzido. */
  animar: boolean;
}

const Contexto = createContext<PreferenciasResolvidas>({ ...PREFERENCIAS_PADRAO, esquema: "claro", animar: true });

/** "Remover animações" (Android) ou "Reduzir movimento" (iOS). */
export function useMovimentoReduzido(): boolean {
  const [reduzido, setReduzido] = useState(false);
  useEffect(() => {
    let vivo = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((valor) => {
      if (vivo) setReduzido(valor);
    });
    const assinatura = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduzido);
    return () => {
      vivo = false;
      assinatura.remove();
    };
  }, []);
  return reduzido;
}

/**
 * Preferências da área. No app, os valores vêm do perfil da criança (ou `modo: "pais"` na área dos
 * responsáveis); no Storybook, da barra de ferramentas. Um provedor dentro de outro herda o que não
 * mudar, como os atributos `data-*` da web.
 */
export function ProvedorDePreferencias({ valor, children }: { valor?: Partial<Preferencias>; children: ReactNode }) {
  const acima = useContext(Contexto);
  const sistema = useColorScheme();
  const movimentoReduzido = useMovimentoReduzido();
  const resolvidas = useMemo<PreferenciasResolvidas>(() => {
    const preferencias = { ...acima, ...valor };
    const esquema: ColorScheme = preferencias.tema === "sistema" ? (sistema === "dark" ? "escuro" : "claro") : preferencias.tema;
    return { ...preferencias, esquema, animar: !preferencias.baixoEstimulo && !movimentoReduzido };
  }, [acima, valor, sistema, movimentoReduzido]);
  return <Contexto.Provider value={resolvidas}>{children}</Contexto.Provider>;
}

export function usePreferencias(): PreferenciasResolvidas {
  return useContext(Contexto);
}

/** Cores resolvidas para o tema e o contraste atuais (equivale às variáveis `--cor-*` da web). */
export function useTokens(): SemanticColors {
  const { esquema, contraste } = usePreferencias();
  return useMemo(() => resolveColors(esquema, contraste), [esquema, contraste]);
}

/** Cores de cada habilidade no tema atual (`--habilidade-*-forte` e `--habilidade-*-suave`). */
export function useCoresDeHabilidade(): Record<SkillColorKey, { forte: string; suave: string }> {
  return skillColors[usePreferencias().esquema];
}
