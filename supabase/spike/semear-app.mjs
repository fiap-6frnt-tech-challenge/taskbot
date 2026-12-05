// SPIKE A — dados fixos para testar o fluxo no app (Supabase LOCAL).
//   node supabase/spike/semear-app.mjs
// Responsável: ana@spike.local / senha-do-spike-123 · Lia (PIN 1234) e Theo (PIN 4321)

import { execSync } from "node:child_process";

// pnpm no PATH ou, sem ele, pelo corepack (o packageManager fixa a versão)
function statusDoSupabase() {
  for (const pm of ["pnpm", "corepack pnpm"]) {
    try {
      return execSync(`${pm} dlx supabase status -o env`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    } catch {}
  }
  throw new Error("Supabase local não está rodando (supabase status)");
}
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  statusDoSupabase()
    .split(/\r?\n/)
    .map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
if (!/127\.0\.0\.1|localhost/.test(env.API_URL ?? "")) throw new Error("Só para o Supabase local");

const db = createClient(env.API_URL, env.ANON_KEY ?? env.PUBLISHABLE_KEY, { auth: { persistSession: false } });
const email = "ana@spike.local";
const password = "senha-do-spike-123";

let { error } = await db.auth.signInWithPassword({ email, password });
if (error) {
  ({ error } = await db.auth.signUp({ email, password }));
  if (error) throw error;
  const { error: e2 } = await db.rpc("create_family", { family_name: "Família Souza", guardian_name: "Ana" });
  if (e2) throw e2;
}
const { data: g } = await db.from("guardians").select("family_id").single();
const { data: existentes } = await db.from("children").select("name");
for (const [nome, pin, tarefas] of [
  ["Lia", "1234", ["Arrumar a mochila", "Escovar os dentes"]],
  ["Theo", "4321", ["Lição de matemática"]],
]) {
  if (existentes.some((c) => c.name === nome)) continue;
  const { data: c } = await db.from("children").insert({ family_id: g.family_id, name: nome, birth_date: "2016-05-01" }).select().single();
  await db.rpc("set_child_pin", { child: c.id, pin });
  for (const title of tarefas) {
    await db.from("tasks").insert({ family_id: g.family_id, child_id: c.id, title, icon: "mochila", skill: "organizacao", recurrence: { tipo: "diaria" }, period: "manha" });
  }
}
console.log("Pronto: ana@spike.local · Lia 1234 · Theo 4321");
