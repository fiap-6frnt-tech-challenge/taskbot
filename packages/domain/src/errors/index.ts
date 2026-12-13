export type DomainErrorCode =
  | "nao_encontrado"
  | "saldo_insuficiente"
  | "status_invalido"
  | "fora_da_familia"
  | "conflito_de_versao"
  | "acao_nao_permitida"
  | "dados_invalidos"
  | "sem_permissao"
  | "convite_invalido"
  | "pin_bloqueado";

export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
    /** Ex.: no `status_invalido`, quem fez a outra ação e quando ("Já aprovada por Ana às 18h02"). */
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export interface Conflict {
  by: string;
  at: Date;
  status?: string;
}

// ADR-004, regra 3: o banco manda `por`, `em` e `estado` no conflito
export function conflictFrom(details: Record<string, unknown> | undefined): Conflict | null {
  const { por, em, estado } = details ?? {};
  if (typeof por !== "string" || !(typeof em === "string" || em instanceof Date)) return null;
  const at = new Date(em);
  if (Number.isNaN(at.getTime())) return null;
  return { by: por, at, ...(typeof estado === "string" ? { status: estado } : {}) };
}
