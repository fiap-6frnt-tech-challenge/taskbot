import "server-only";
import { listAlerts, type FamilyId } from "@taskbot/domain";
import type { Deps } from "@/infra/container";
import type { DestinoDosPais } from "./itens";

export type Contadores = Partial<Record<DestinoDosPais, number>>;

/** Contadores da navegação. Um que falhe some, sem derrubar a área dos pais. */
export async function contarPendencias(deps: Deps, familyId: FamilyId): Promise<Contadores> {
  const [fila, alertas] = await Promise.allSettled([deps.occurrences.listAwaitingByFamily(familyId), listAlerts(deps, familyId)]);
  for (const r of [fila, alertas]) if (r.status === "rejected") console.error(r.reason);
  // TODO(S3-05): contador de Trocas, quando houver a listagem dos pedidos de troca da família
  return {
    "/fila": fila.status === "fulfilled" ? fila.value.length : undefined,
    "/alertas": alertas.status === "fulfilled" ? alertas.value.filter((a) => !a.readAt).length : undefined,
  };
}
