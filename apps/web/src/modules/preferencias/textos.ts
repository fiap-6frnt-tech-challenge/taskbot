import { soundsEnabled, type AccessibilityPreferences, type GuardianPreferences, type InterfaceMode } from "@taskbot/domain";

export type Interface = "automatica" | "atelie" | "laboratorio";
export type ChaveDaLinha = Exclude<keyof AccessibilityPreferences, "soundVolume">;

interface Linha<K extends ChaveDaLinha> {
  chave: K;
  rotulo: string;
  descricao: string;
  opcoes: readonly { valor: AccessibilityPreferences[K]; rotulo: string }[];
}

const linha = <K extends ChaveDaLinha>(l: Linha<K>) => l;

/** Linhas do Figma (Pais · Preferências), na ordem da tela. Interface e volume têm controle próprio. */
export const LINHAS = [
  linha({ chave: "fontScale", rotulo: "Tamanho da fonte", descricao: "4 níveis, somados à escala do sistema", opcoes: [{ valor: 1, rotulo: "A" }, { valor: 2, rotulo: "A+" }, { valor: 3, rotulo: "A++" }, { valor: 4, rotulo: "A+++" }] }),
  linha({ chave: "theme", rotulo: "Tema", descricao: "Claro em tons pastéis ou escuro", opcoes: [{ valor: "sistema", rotulo: "Sistema" }, { valor: "claro", rotulo: "Claro" }, { valor: "escuro", rotulo: "Escuro" }] }),
  linha({ chave: "contrast", rotulo: "Contraste", descricao: "Alto contraste reforça bordas e texto", opcoes: [{ valor: "padrao", rotulo: "Padrão" }, { valor: "alto", rotulo: "Alto" }] }),
  linha({
    chave: "fontFamily",
    rotulo: "Fonte de leitura",
    descricao: "Leitura facilitada (Atkinson Hyperlegible) ou OpenDyslexic",
    opcoes: [{ valor: "padrao", rotulo: "Padrão" }, { valor: "leitura_facilitada", rotulo: "Leitura facilitada" }, { valor: "dislexia", rotulo: "Dislexia" }],
  }),
  linha({ chave: "complexity", rotulo: "Complexidade", descricao: "Modo simples mostra uma coisa por tela", opcoes: [{ valor: "padrao", rotulo: "Padrão" }, { valor: "simples", rotulo: "Simples" }] }),
  linha({ chave: "lowStimulus", rotulo: "Baixo estímulo", descricao: "Sem animações e sem sons", opcoes: [{ valor: false, rotulo: "Desligado" }, { valor: true, rotulo: "Ligado" }] }),
  linha({ chave: "soundsEnabled", rotulo: "Sons", descricao: "Cliques e sinais curtos, sempre com aviso na tela", opcoes: [{ valor: true, rotulo: "Ligados" }, { valor: false, rotulo: "Desligados" }] }),
] as const;

/** Só estas valem para a área dos pais. */
export const CHAVES_DO_RESPONSAVEL: readonly (keyof GuardianPreferences)[] = ["fontScale", "theme", "contrast", "fontFamily", "lowStimulus"];

export const INTERFACES: readonly { valor: Interface; rotulo: string }[] = [
  { valor: "automatica", rotulo: "Automática" },
  { valor: "atelie", rotulo: "Ateliê" },
  { valor: "laboratorio", rotulo: "Laboratório" },
];

export const FAIXAS = {
  atelie: { titulo: "Ateliê · 6–10", texto: "Cartões grandes, um passo por vez, robô flutuando, patentes de inventor." },
  laboratorio: { titulo: "Laboratório · 11–18", texto: "Missões em lista, árvore de habilidades, manual técnico, visual sóbrio." },
} as const;

export const porcento = (volume: number) => `${Math.round(volume * 100)}%`;

/** Texto do cartão "Como fica": o que a criança vai notar com estas preferências. */
export function resumoDaPrevia(p: Partial<AccessibilityPreferences>, crianca: boolean): string {
  const partes = crianca
    ? [p.complexity === "simples" ? "Uma coisa por tela, sem escolhas." : "Lista completa do dia, com escolhas e ordem livre."]
    : ["2 tarefas aguardando você."];
  if (p.lowStimulus) partes.push("Sem animações.");
  if (crianca) partes.push(soundsEnabled({ soundsEnabled: false, soundVolume: 0, lowStimulus: false, ...p } as AccessibilityPreferences) ? `Sons a ${porcento(p.soundVolume ?? 0)}.` : "Sem sons.");
  return partes.join(" ");
}

export interface DadosDaPrevia {
  modo: InterfaceMode | "pais";
  preferencias: Partial<AccessibilityPreferences>;
}

/** Endereço da prévia com as preferências na busca: a primeira pintura já sai certa. */
export function enderecoDaPrevia({ modo, preferencias: p }: DadosDaPrevia): string {
  const busca = new URLSearchParams({ modo });
  for (const [chave, valor] of Object.entries(p)) busca.set(chave, String(valor));
  return `/preferencias/previa?${busca}`;
}

export function lerPrevia(busca: Record<string, string | string[] | undefined>): DadosDaPrevia {
  const texto = (k: string) => (typeof busca[k] === "string" ? (busca[k] as string) : undefined);
  const modo = texto("modo");
  return {
    modo: modo === "atelie" || modo === "laboratorio" ? modo : "pais",
    preferencias: {
      fontScale: (Number(texto("fontScale")) || 1) as AccessibilityPreferences["fontScale"],
      theme: (texto("theme") ?? "sistema") as AccessibilityPreferences["theme"],
      contrast: (texto("contrast") ?? "padrao") as AccessibilityPreferences["contrast"],
      fontFamily: (texto("fontFamily") ?? "padrao") as AccessibilityPreferences["fontFamily"],
      complexity: (texto("complexity") ?? "padrao") as AccessibilityPreferences["complexity"],
      lowStimulus: texto("lowStimulus") === "true",
      soundsEnabled: texto("soundsEnabled") === "true",
      soundVolume: Number(texto("soundVolume") ?? 0),
    },
  };
}
