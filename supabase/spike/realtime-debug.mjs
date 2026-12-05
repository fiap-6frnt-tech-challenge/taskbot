// SPIKE A — diagnóstico do Realtime (postgres_changes) com RLS.
import { createClient } from "@supabase/supabase-js";
const [URL, ANON] = process.argv.slice(2);
const c = createClient(URL, ANON, { auth: { persistSession: false } });
const email = `rt.${Date.now().toString(36)}@spike.local`;
await c.auth.signUp({ email, password: "senha-do-spike-123" });
const { data: fam } = await c.rpc("create_family", { family_name: "RT", guardian_name: "RT" });
const { data: filho } = await c.from("children").insert({ family_id: fam, name: "Rui", birth_date: "2016-01-01" }).select().single();
const { data: t } = await c.from("tasks").insert({ family_id: fam, child_id: filho.id, title: "t", icon: "x", skill: "casa", recurrence: {}, period: "manha" }).select().single();
const eventos = [];
const canal = c.channel("debug").on("postgres_changes", { event: "*", schema: "public", table: "task_completions" }, (p) => eventos.push(p.eventType));
await new Promise((r) => canal.subscribe((status, err) => { console.log("status:", status, err?.message ?? ""); if (status === "SUBSCRIBED") r(); }));
for (const espera of [500, 3000]) {
  await new Promise((r) => setTimeout(r, espera));
  const { error } = await c.from("task_completions").insert({ family_id: fam, task_id: t.id, child_id: filho.id, date: espera === 500 ? "2026-01-01" : "2026-01-02" });
  console.log(`insert após ${espera}ms`, error?.message ?? "ok");
}
await new Promise((r) => setTimeout(r, 5000));
console.log("eventos recebidos:", eventos);
process.exit(0);
