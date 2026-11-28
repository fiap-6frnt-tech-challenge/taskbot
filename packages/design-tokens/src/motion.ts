/**
 * Tudo desliga em baixo estímulo e com prefers-reduced-motion. Nada pisca mais de 3 vezes por
 * segundo. No Laboratório, só brilho, carimbo e transições.
 */
export const motion = {
  transitionMs: 200,
  easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  maxFlashesPerSecond: 3,
} as const;

export type AnimationName =
  | "pecaEncaixando"
  | "mascoteFlutuando"
  | "brilhoCheck"
  | "subidaDeNivel"
  | "carimbo"
  | "temporizador"
  | "ondasAjuda"
  | "transicoes";

export interface AnimationSpec {
  usage: string;
  atelie: boolean;
  /** "estatico" mostra só o estado final */
  laboratorio: boolean | "estatico";
  durationMs?: number | { atelie: number; laboratorio: number };
  loop?: boolean;
}

export const animations: Record<AnimationName, AnimationSpec> = {
  pecaEncaixando: { usage: "Peça nova entra no robô com leve quique", atelie: true, laboratorio: false, durationMs: 700 },
  mascoteFlutuando: {
    usage: "Mascote sobe e desce 7 px e a hélice gira",
    atelie: true,
    laboratorio: false,
    durationMs: 3200,
    loop: true,
  },
  brilhoCheck: { usage: "Ao concluir a tarefa, 2 pulsos de brilho ciano no ✓ do peito", atelie: true, laboratorio: true, durationMs: 1600 },
  subidaDeNivel: { usage: "Subida de nível: 4 faíscas ciano giram 90°", atelie: true, laboratorio: false, durationMs: 800 },
  carimbo: { usage: "Carimbo de aprovado cai e assenta", atelie: true, laboratorio: true, durationMs: { atelie: 380, laboratorio: 300 } },
  temporizador: { usage: "Anel do temporizador esvazia de forma contínua, sem contagem piscando", atelie: true, laboratorio: false },
  ondasAjuda: { usage: "2 ondas saem da antena quando a criança pede ajuda", atelie: true, laboratorio: "estatico" },
  transicoes: { usage: "Cores e bordas", atelie: true, laboratorio: true, durationMs: motion.transitionMs },
};

export type SoundName = "clique" | "encaixe" | "bipeAprovado" | "melodiaNivel" | "sinalAjuda" | "sinoTemporizador";

export interface SoundSpec {
  usage: string;
  atelie: boolean;
  laboratorio: boolean;
}

/** Nenhum som de punição ou de erro; todo som tem aviso visual equivalente. */
export const sounds: Record<SoundName, SoundSpec> = {
  clique: { usage: "Clique mecânico suave ao tocar em botões", atelie: true, laboratorio: true },
  encaixe: { usage: "\"Clac\" de encaixe quando a peça entra no robô", atelie: true, laboratorio: false },
  bipeAprovado: { usage: "Bipe de 2 tons quando a tarefa é aprovada", atelie: true, laboratorio: true },
  melodiaNivel: { usage: "Melodia de 3 notas na subida de nível", atelie: true, laboratorio: false },
  sinalAjuda: { usage: "Sinal calmo quando o pedido de ajuda é enviado", atelie: true, laboratorio: false },
  sinoTemporizador: { usage: "Sino suave no fim do temporizador", atelie: true, laboratorio: false },
};

export const soundRules = { maxDurationMs: 1000 } as const;
