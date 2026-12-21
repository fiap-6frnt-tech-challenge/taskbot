import { MASCOTE, MASCOTE_ESTAGIOS, MASCOTE_TURBO_COM_RARAS, PECAS_RARAS_DO_MASCOTE } from "./ilustracoes";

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
  /** Sobe e desce no Ateliê; parado no Laboratório, no baixo estímulo e com movimento reduzido. */
  flutuar?: boolean;
}

export function desenhoDoMascote({ expressao, cor = "lavanda", nome = "Faísca", descricao }: Omit<MascoteProps, "tamanho" | "flutuar">) {
  const { viewBox, svg } = MASCOTE[expressao];
  return {
    viewBox,
    svg: svg.replaceAll(CORES_DO_ROBO.lavanda, CORES_DO_ROBO[cor]),
    descricao: descricao ?? `${nome}, o robô, ${HUMOR[expressao]}`,
  };
}

export type EstagioDoRobo = keyof typeof MASCOTE_ESTAGIOS;
export type PecaRaraDoRobo = keyof typeof PECAS_RARAS_DO_MASCOTE;

const RARAS: readonly PecaRaraDoRobo[] = ["antena_dourada", "oculos_aurora", "adesivo_estrela"];

export interface RoboMontadoProps {
  /** Estágio geral: a média dos níveis das 4 peças, arredondada para baixo. */
  estagio: EstagioDoRobo;
  /** Peças raras ganhas: aparecem em qualquer estágio. */
  raras?: readonly PecaRaraDoRobo[];
  cor?: CorDoRobo;
  tamanho?: number;
  /** Diz o estágio e as peças: "Faísca, estágio Funcionando. Hélice Turbo, …". */
  descricao: string;
  flutuar?: boolean;
}

/** Figma: Mascote · Estágio. Com as três peças raras no estágio 4, vale a variante "4 Turbo com peças raras". */
export function desenhoDoRobo({ estagio, raras = [], cor = "lavanda" }: Pick<RoboMontadoProps, "estagio" | "raras" | "cor">) {
  const ganhas = RARAS.filter((rara) => raras.includes(rara));
  const svg = estagio === 4 && ganhas.length === RARAS.length
    ? MASCOTE_TURBO_COM_RARAS
    : MASCOTE_ESTAGIOS[estagio] + ganhas.map((rara) => PECAS_RARAS_DO_MASCOTE[rara]).join("");
  // Só a cabeça muda de cor: a lente lavanda dos óculos aurora vem depois e fica como está
  return { viewBox: "0 0 150 166", svg: svg.replace(CORES_DO_ROBO.lavanda, CORES_DO_ROBO[cor]) };
}
