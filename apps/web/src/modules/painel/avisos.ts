export type AvisoDoPainel = "confirmada" | "adiada" | "hoje_nao" | "desfeita" | "mudou" | "nao_permitida" | "indisponivel" | "erro";

// shortcut: o adaptador Supabase ainda não tem as portas v2 de tarefas; sai quando o S1-03 entregar
export const SEM_PAINEL_V2 = "As tarefas de hoje e o robô ainda não estão ligados ao banco. Por enquanto, eles funcionam no modo demonstração.";

export const AVISOS: Record<AvisoDoPainel, { texto: string; tipo: "sucesso" | "informacao" | "erro" }> = {
  confirmada: { tipo: "sucesso", texto: "Tarefa confirmada. As peças já foram para o robô." },
  adiada: { tipo: "sucesso", texto: "Tarefa adiada. Ela aparece na nova data." },
  hoje_nao: { tipo: "sucesso", texto: "Combinado: essa tarefa não acontece hoje." },
  desfeita: { tipo: "sucesso", texto: "Pronto: a tarefa voltou para hoje." },
  mudou: { tipo: "informacao", texto: "A tarefa mudou enquanto a tela estava aberta. A linha já mostra como ela está agora." },
  nao_permitida: { tipo: "informacao", texto: "Essa mudança não vale mais para esta tarefa. A linha já mostra o que dá para fazer agora." },
  indisponivel: { tipo: "informacao", texto: SEM_PAINEL_V2 },
  erro: { tipo: "erro", texto: "Não conseguimos salvar agora. Tente de novo daqui a pouco." },
};

export const ehAviso = (valor: unknown): valor is AvisoDoPainel => typeof valor === "string" && Object.hasOwn(AVISOS, valor);
