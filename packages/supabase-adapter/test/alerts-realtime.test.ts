import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { subscribeToFamilyAlerts, subscribeToFamilyChanges } from "../src/alerts";

function cliente(channel: object, sessao = Promise.resolve()) {
  return { channel: vi.fn(() => channel), removeChannel: vi.fn(), realtime: { setAuth: vi.fn(() => sessao) } } as unknown as SupabaseClient;
}

describe("assinatura de alertas", () => {
  it("filtra a família, invalida após conectar e reconectar e remove o canal", async () => {
    let changed = () => {};
    let status = (_status: string, _error?: Error) => {};
    const channel = {
      on: vi.fn((_type, _filter, callback) => { changed = callback; return channel; }),
      subscribe: vi.fn((callback) => { status = callback; return channel; }),
    };
    const db = cliente(channel);
    const invalidate = vi.fn();
    const error = vi.fn();
    const unsubscribe = subscribeToFamilyAlerts(db, "family-a", invalidate, error);
    await vi.waitFor(() => expect(channel.subscribe).toHaveBeenCalledOnce());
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

  it("assina alertas e ocorrências da família no mesmo canal", async () => {
    const channel = { on: vi.fn(() => channel), subscribe: vi.fn(() => channel) };
    const db = cliente(channel);
    subscribeToFamilyChanges(db, "family-a", ["alerts", "task_completions"], vi.fn());
    await vi.waitFor(() => expect(channel.subscribe).toHaveBeenCalledOnce());
    expect(db.channel).toHaveBeenCalledOnce();
    expect(channel.on.mock.calls.map((c: unknown[]) => c[1])).toEqual([
      { event: "*", schema: "public", table: "alerts", filter: "family_id=eq.family-a" },
      { event: "*", schema: "public", table: "task_completions", filter: "family_id=eq.family-a" },
    ]);
  });

  it("só assina depois que o cliente leu a sessão, e não assina se a tela saiu antes", async () => {
    let lida = () => {};
    const sessao = new Promise<void>((resolve) => { lida = resolve; });
    const channel = { on: vi.fn(() => channel), subscribe: vi.fn(() => channel) };
    const db = cliente(channel, sessao);
    subscribeToFamilyChanges(db, "family-a", ["alerts"], vi.fn());
    const sair = subscribeToFamilyChanges(db, "family-a", ["alerts"], vi.fn());
    sair();
    expect(db.channel).not.toHaveBeenCalled();
    lida();
    await vi.waitFor(() => expect(channel.subscribe).toHaveBeenCalled());
    expect(db.channel).toHaveBeenCalledOnce();
    expect(db.removeChannel).not.toHaveBeenCalled();
  });
});
