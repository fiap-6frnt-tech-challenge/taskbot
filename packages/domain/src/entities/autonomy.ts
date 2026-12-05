/**
 * Nível de autonomia informado pelo responsável ao confirmar uma tarefa.
 * Nunca existe "falhou": pedir ajuda continua valendo.
 */
export type Autonomy = "sozinho" | "com_lembrete" | "com_ajuda";

/** Pontos de evolução da habilidade por autonomia (ADR-002, item 3). Valor fixo por tarefa. */
export const SKILL_XP_BY_AUTONOMY: Record<Autonomy, number> = {
  sozinho: 25,
  com_lembrete: 12,
  com_ajuda: 6,
};
