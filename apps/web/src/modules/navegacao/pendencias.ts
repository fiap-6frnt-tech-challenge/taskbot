import "server-only";
import { listAlerts, type FamilyId } from "@taskbot/domain";
import type { Deps } from "@/infra/container";
import { contarPedidosAguardando } from "@/modules/trocas";
import type { DestinoDosPais } from "./itens";

export type Contadores = Partial<Record<DestinoDosPais, number>>;

/** Contadores da navegação. Um que falhe some, sem derrubar a área dos pais. */
export async function contarPendencias(deps: Deps, familyId: FamilyId): Promise<Contadores> {
  const [fila, trocas, alertas] = await Promise.allSettled([
    deps.occurrences.listAwaitingByFamily(familyId),
    contarPedidosAguardando(deps, familyId),
    listAlerts(deps, familyId),
  ]);
  for (const r of [fila, trocas, alertas]) if (r.status === "rejected") console.error(r.reason);
  return {
    "/fila": fila.status === "fulfilled" ? fila.value.length : undefined,
    "/trocas": trocas.status === "fulfilled" ? trocas.value : undefined,
    "/alertas": alertas.status === "fulfilled" ? alertas.value.filter((a) => !a.readAt).length : undefined,
  };
}
