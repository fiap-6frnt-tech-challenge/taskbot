/**
 * Nível de autonomia informado pelo responsável ao confirmar uma tarefa.
 * Nunca existe "falhou": pedir ajuda continua valendo.
 */
export type Autonomy = "sozinho" | "com_lembrete" | "com_ajuda";

/** Pontos de evolução da habilidade por nível de autonomia (sozinho > lembrete > ajuda). */
export const SKILL_XP_BY_AUTONOMY: Record<Autonomy, number> = {
  sozinho: 3,
  com_lembrete: 2,
  com_ajuda: 1,
};
