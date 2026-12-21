import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { addDays, toIsoDate, type Alert, type AlertRepository } from "@taskbot/domain";
import { schoolEventFromRow } from "./mappers";
import { mapSupabaseError } from "./errors";

function checked<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw mapSupabaseError(result.error);
  return result.data;
}

export function createAlertRepository(db: SupabaseClient): AlertRepository {
  return {
    async list(familyId) {
      const rows = checked(await db.from("alerts").select("*").eq("family_id", familyId).order("created_at", { ascending: false }));
      return (rows ?? []).map((row): Alert => ({
        id: row.id, familyId: row.family_id, kind: row.kind, refId: row.ref_id,
        data: row.data, createdAt: new Date(row.created_at),
        ...(row.child_id ? { childId: row.child_id } : {}),
        ...(row.read_at ? { readAt: new Date(row.read_at) } : {}),
      }));
    },
    async markRead(familyId, alertId, at) {
      checked(await db.from("alerts").update({ read_at: at.toISOString() }).eq("family_id", familyId).eq("id", alertId).is("read_at", null));
    },
    async getSettings(familyId) {
      const row = checked(await db.from("families").select("alert_settings").eq("id", familyId).maybeSingle());
      return row ? row.alert_settings : null;
    },
    async saveSettings(familyId, settings) {
      const row = checked(await db.from("families").update({ alert_settings: settings }).eq("id", familyId).select("id").maybeSingle());
      if (!row) throw new Error("Família não encontrada");
    },
    async summary(familyId, date, timezone) {
      const [completionResult, helpResult, redemptionResult, eventResult] = await Promise.all([
        db.from("task_completions").select("status, approved_at").eq("family_id", familyId).in("status", ["feita", "aguardando"]),
        db.from("alerts").select("created_at").eq("family_id", familyId).eq("kind", "ajuda"),
        db.from("redemptions").select("id", { count: "exact", head: true }).eq("family_id", familyId).eq("status", "aguardando"),
        db.from("school_events").select("*").eq("family_id", familyId).eq("date", addDays(date, 1)).order("time"),
      ]);
      const completions = checked(completionResult) ?? [];
      const help = checked(helpResult) ?? [];
      checked(redemptionResult);
      const events = checked(eventResult) ?? [];
      const onDay = (value: string | null) => value !== null && toIsoDate(new Date(value), timezone) === date;
      return {
        date,
        completed: completions.filter(row => row.status === "feita" && onDay(row.approved_at)).length,
        awaiting: completions.filter(row => row.status === "aguardando").length,
        help: help.filter(row => onDay(row.created_at)).length,
        redemptions: redemptionResult.count ?? 0,
        tomorrowEvents: events.map(schoolEventFromRow),
      };
    },
  };
}

let subscriptionSequence = 0;

export type FamilyTable = "alerts" | "task_completions" | "redemptions";

export function subscribeToFamilyAlerts(db: SupabaseClient, familyId: string, invalidate: () => void, onError?: (error: Error) => void): () => void {
  return subscribeToFamilyChanges(db, familyId, ["alerts"], invalidate, onError);
}

// Invalida também após a subscrição (inclusive reconexões), fechando a janela de partida.
// Com task_completions, a fila perde o item que outro responsável decidiu: aprovar não grava alerta.
export function subscribeToFamilyChanges(db: SupabaseClient, familyId: string, tables: FamilyTable[], invalidate: () => void, onError?: (error: Error) => void): () => void {
  let channel: RealtimeChannel | undefined;
  let stopped = false;
  // O canal entra com o token que o cliente já tem. Na web, a sessão ainda está sendo lida dos cookies:
  // sem esperar, ele entraria como anon, e o banco recusaria a assinatura.
  void db.realtime.setAuth().then(() => {
    if (stopped) return;
    channel = db.channel(`familia:${familyId}:${++subscriptionSequence}`);
    for (const table of tables) {
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `family_id=eq.${familyId}` }, invalidate);
    }
    channel.subscribe((status, error) => {
      if (status === "SUBSCRIBED") invalidate();
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") onError?.(error ?? new Error(`Realtime: ${status}`));
    });
  });
  return () => {
    stopped = true;
    if (channel) void db.removeChannel(channel);
  };
}
