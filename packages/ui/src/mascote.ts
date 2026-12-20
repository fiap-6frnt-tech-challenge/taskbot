import { MASCOTE } from "./ilustracoes";

export type ExpressaoMascote = keyof typeof MASCOTE;

/** Figma: Mascote · Cor do corpo. O desenho é o mesmo; só a cabeça muda. */
export const CORES_DO_ROBO = { lavanda: "#E4DDFB", aqua: "#C9F1F1", rosa: "#FAD4E6", pessego: "#FFE5C2" } as const;
export type CorDoRobo = keyof typeof CORES_DO_ROBO;

const HUMOR: Record<ExpressaoMascote, string> = {
  feliz: "feliz",
  incentivo: "piscando para incentivar",
  foco: "concentrado",
  pediuAjuda: "chamando ajuda",
  esperando: "esperando",
  comemora: "comemorando",
  felizComCheck: "feliz com o ✓ do peito aceso",
  comemoraComFaiscas: "comemorando entre faíscas",
};

export interface MascoteProps {
  expressao: ExpressaoMascote;
  tamanho?: number;
  cor?: CorDoRobo;
  /** Nome que a criança deu ao robô; entra no texto alternativo. */
  nome?: string;
  /** Troca o texto alternativo inteiro. Vazio: decorativo, fora do leitor de tela. */
  descricao?: string;
}

export function desenhoDoMascote({ expressao, cor = "lavanda", nome = "Faísca", descricao }: Omit<MascoteProps, "tamanho">) {
  const { viewBox, svg } = MASCOTE[expressao];
  return {
    viewBox,
    svg: svg.replaceAll(CORES_DO_ROBO.lavanda, CORES_DO_ROBO[cor]),
    descricao: descricao ?? `${nome}, o robô, ${HUMOR[expressao]}`,
  };
}
