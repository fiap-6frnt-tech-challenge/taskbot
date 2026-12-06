export type EstadoPin = "digitando" | "erro" | "confirmado";

/** Textos do Figma (Formulários e feedback › Campo de PIN). O erro não culpa: o robô ajuda. */
export const MENSAGENS_DO_PIN = {
  erro: "Hmm, não é esse. Tente de novo, sem pressa.",
  confirmado: "Tudo certo! Abrindo…",
} as const;

/** "Digite seus 4 números", "Faltam 2 números", "Falta 1 número" ou a mensagem do estado. */
export function mensagemDoPin(digitados: number, digitos: number, estado: EstadoPin): string {
  if (estado !== "digitando") return MENSAGENS_DO_PIN[estado];
  if (digitados === 0) return `Digite seus ${digitos} números`;
  const faltam = Math.max(digitos - digitados, 0);
  if (faltam === 0) return "Conferindo…";
  return faltam === 1 ? "Falta 1 número" : `Faltam ${faltam} números`;
}

/** O que o leitor de tela diz do campo: quantos números já foram digitados, nunca quais. */
export function descricaoDoPin(digitados: number, digitos: number): string {
  return digitados === 1 ? `1 de ${digitos} números digitado` : `${digitados} de ${digitos} números digitados`;
}
