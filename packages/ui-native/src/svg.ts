import { colorVarName, type SemanticColors, type SkillColorKey } from "@taskbot/design-tokens";

export interface CoresDoSvg {
  cores: SemanticColors;
  habilidades: Record<SkillColorKey, { forte: string; suave: string }>;
}

const VARIAVEL = /var\((--[a-z0-9-]+)\)/g;

/** `--cor-marca-suave` → cor do tema; `--habilidade-casa-suave` → cor da habilidade. */
function resolverVariavel(nome: string, { cores, habilidades }: CoresDoSvg): string | undefined {
  const cor = (Object.keys(cores) as (keyof SemanticColors)[]).find((chave) => colorVarName(chave) === nome);
  if (cor) return cores[cor];
  const habilidade = /^--habilidade-([a-z]+)-(forte|suave)$/.exec(nome);
  if (habilidade) return habilidades[habilidade[1] as SkillColorKey]?.[habilidade[2] as "forte" | "suave"];
  return undefined;
}

/**
 * Os desenhos de `@taskbot/ui/ilustracoes` pintam com variáveis CSS em `style` (para seguir tema e
 * contraste na web). O react-native-svg não resolve variáveis: aqui o `style` vira atributos com a
 * cor do tema atual.
 */
export function svgComCores(svg: string, contexto: CoresDoSvg): string {
  return svg.replace(/style="([^"]*)"/g, (_trecho, declaracoes: string) =>
    declaracoes
      .split(";")
      .map((declaracao) => declaracao.trim())
      .filter(Boolean)
      .map((declaracao) => {
        const [propriedade = "", ...resto] = declaracao.split(":");
        const valor = resto.join(":").trim().replace(VARIAVEL, (original, nome: string) => resolverVariavel(nome, contexto) ?? original);
        return `${propriedade.trim()}="${valor}"`;
      })
      .join(" "),
  );
}
