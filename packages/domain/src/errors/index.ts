export class DomainError extends Error {
  constructor(
    public readonly code:
      | "nao_encontrado"
      | "saldo_insuficiente"
      | "status_invalido"
      | "fora_da_familia"
      | "conflito_de_versao"
      | "acao_nao_permitida"
      | "dados_invalidos",
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}
