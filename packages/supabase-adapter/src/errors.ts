import { DomainError, type DomainErrorCode } from "@taskbot/domain";

export function mapSupabaseError(error: { message: string; details?: string | null }): Error {
  const permission = ["so_responsavel", "so_crianca", "sem_sessao", "sessao_nao_anonima"];
  const codes: DomainErrorCode[] = ["nao_encontrado", "saldo_insuficiente", "status_invalido", "fora_da_familia", "conflito_de_versao", "acao_nao_permitida", "dados_invalidos", "convite_invalido", "pin_bloqueado"];
  const code = permission.includes(error.message) ? "sem_permissao" : codes.find(c => c === error.message);
  if (!code) return new Error(error.message);
  let details: Record<string, unknown> | undefined;
  try {
    const parsed: unknown = error.details ? JSON.parse(error.details) : undefined;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) details = parsed as Record<string, unknown>;
  } catch { details = error.details ? { raw: error.details } : undefined; }
  return new DomainError(code, error.message, details);
}
