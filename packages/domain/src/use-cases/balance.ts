import { computeBalance, type Balance, type ChildId, type LedgerEntry, type LedgerKind, type Redemption } from "../entities";
import type { LedgerRepository, RedemptionRepository } from "../ports";
import { toIsoDate } from "./dates";

export interface BalanceDeps {
  ledger: LedgerRepository;
  redemptions: RedemptionRepository;
}

/** Saldo (soma do extrato), reservado (pedidos aguardando) e disponível. */
export function balanceOf(entries: LedgerEntry[], redemptions: Redemption[]): Balance {
  const reserved = redemptions.filter((r) => r.status === "aguardando").reduce((sum, r) => sum + r.cost, 0);
  return computeBalance(entries, reserved);
}

export async function getBalance(deps: BalanceDeps, input: { childId: ChildId }): Promise<Balance> {
  const [entries, redemptions] = await Promise.all([deps.ledger.listByChild(input.childId), deps.redemptions.listByChild(input.childId)]);
  return balanceOf(entries, redemptions);
}

export interface StatementLine {
  /** "reserva" não é lançamento: vem dos pedidos aguardando e só tira do disponível. */
  kind: LedgerKind | "reserva";
  amount: number;
  /** Ocorrência, semana do bônus ou pedido de troca. */
  refId: string;
  at: Date;
  /** Responsável (ou a criança, na reserva). Vazio quando é o TaskBot. */
  by?: string;
  /** Saldo depois da linha (a reserva não muda o saldo). */
  balanceAfter: number;
}

/** Extrato da criança no período (datas AAAA-MM-DD, inclusive, no fuso da família), com o saldo depois de cada linha. */
export async function getStatement(
  deps: BalanceDeps,
  input: { childId: ChildId; from: string; to: string; timezone?: string },
): Promise<StatementLine[]> {
  const [entries, redemptions] = await Promise.all([deps.ledger.listByChild(input.childId), deps.redemptions.listByChild(input.childId)]);
  const events = [
    ...entries.map((e) => ({ kind: e.kind as StatementLine["kind"], amount: e.amount, refId: e.refId, at: e.createdAt, by: e.createdBy })),
    ...redemptions
      .filter((r) => r.status === "aguardando")
      .map((r) => ({ kind: "reserva" as const, amount: -r.cost, refId: r.id, at: r.requestedAt, by: r.childId })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  let balance = 0;
  const lines: StatementLine[] = [];
  for (const event of events) {
    if (event.kind !== "reserva") balance += event.amount;
    const day = toIsoDate(event.at, input.timezone);
    if (day < input.from || day > input.to) continue;
    lines.push({ kind: event.kind, amount: event.amount, refId: event.refId, at: event.at, ...(event.by ? { by: event.by } : {}), balanceAfter: balance });
  }
  return lines;
}
