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
