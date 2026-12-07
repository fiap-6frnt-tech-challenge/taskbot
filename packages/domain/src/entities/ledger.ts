import type { ChildId, GuardianId, LedgerEntryId } from "./ids";

/** Lançamentos do extrato de peças. Não há ajuste manual. */
export type LedgerKind = "tarefa" | "bonus" | "troca" | "estorno";

export interface LedgerEntry {
  id: LedgerEntryId;
  childId: ChildId;
  kind: LedgerKind;
  /** Positivo entra, negativo sai. */
  amount: number;
  /** Ocorrência, semana do bônus (`<criança>:<segunda-feira>`) ou pedido de troca. */
  refId: string;
  /** N-ésima aprovação da ocorrência; com `kind` e `refId`, forma a chave única do efeito. */
  seq: number;
  /** Vazio quando é o TaskBot (confirmação automática ou bônus). */
  createdBy?: GuardianId;
  createdAt: Date;
}

export interface Balance {
  /** Soma do extrato. */
  pieces: number;
  /** Peças dos pedidos de troca aguardando. */
  reserved: number;
  /** pieces − reserved. É o que a criança vê e pode usar. */
  available: number;
}

/** Chave única do efeito no extrato: repetir a ação não repete o lançamento. */
export const ledgerKey = (entry: Pick<LedgerEntry, "kind" | "refId" | "seq">) => `${entry.kind}:${entry.refId}:${entry.seq}`;

export function computeBalance(entries: LedgerEntry[], reserved: number): Balance {
  const pieces = entries.reduce((sum, entry) => sum + entry.amount, 0);
  return { pieces, reserved, available: pieces - reserved };
}
