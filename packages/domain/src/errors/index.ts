export class DomainError extends Error {
  constructor(
    public readonly code:
      | "nao_encontrado"
      | "saldo_insuficiente"
      | "status_invalido"
      | "fora_da_familia",
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}
