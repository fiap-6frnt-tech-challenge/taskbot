import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { subscribeToFamilyAlerts } from "../src/alerts";

describe("assinatura de alertas", () => {
  it("filtra a família, invalida após conectar e reconectar e remove o canal", () => {
    let changed = () => {};
    let status = (_status: string, _error?: Error) => {};
    const channel = {
      on: vi.fn((_type, _filter, callback) => { changed = callback; return channel; }),
      subscribe: vi.fn((callback) => { status = callback; return channel; }),
    };
    const db = { channel: vi.fn(() => channel), removeChannel: vi.fn() } as unknown as SupabaseClient;
    const invalidate = vi.fn();
    const error = vi.fn();
    const unsubscribe = subscribeToFamilyAlerts(db, "family-a", invalidate, error);
    expect(channel.on).toHaveBeenCalledWith("postgres_changes", { event: "*", schema: "public", table: "alerts", filter: "family_id=eq.family-a" }, expect.any(Function));
    status("SUBSCRIBED");
    changed();
    status("SUBSCRIBED");
    expect(invalidate).toHaveBeenCalledTimes(3);
    status("CHANNEL_ERROR", new Error("offline"));
    expect(error).toHaveBeenCalledOnce();
    unsubscribe();
    expect(db.removeChannel).toHaveBeenCalledWith(channel);
  });
});
