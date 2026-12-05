// SPIKE A — prova da sessão da criança contra o Supabase LOCAL.
//
//   pnpm dlx supabase start && pnpm dlx supabase db reset
//   node supabase/spike/sessao-da-crianca.mjs
//
// Lê URL e chaves de `supabase status -o env`. A service_role (local, de demonstração) só
// prepara e limpa o cenário; tudo o que é provado usa a chave publishable/anon, como os apps.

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
    .map((linha) => linha.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
const URL = env.API_URL;
const ANON = env.ANON_KEY ?? env.PUBLISHABLE_KEY;
const SERVICE = env.SERVICE_ROLE_KEY ?? env.SECRET_KEY;
if (!URL || !ANON || !SERVICE) throw new Error("Supabase local não está rodando (supabase status)");
if (!/127\.0\.0\.1|localhost/.test(URL)) throw new Error("O spike só roda contra o Supabase local");

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const novoCliente = () => createClient(URL, ANON, opcoes);
const admin = createClient(URL, SERVICE, opcoes);

const resultados = [];
function confere(nome, ok, detalhe = "") {
  resultados.push({ nome, ok });
  console.log(`${ok ? "✔" : "✘"} ${nome}${detalhe ? ` — ${detalhe}` : ""}`);
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const sufixo = Date.now().toString(36);

// ---------------------------------------------------------------------------
console.log("\n# Cenário: Família Souza (Lia e Theo) e Família Lima (Bia)\n");

async function responsavel(email, familia) {
  const c = novoCliente();
  const { error } = await c.auth.signUp({ email, password: "senha-do-spike-123" });
  if (error) throw error;
  const { data: familyId, error: e2 } = await c.rpc("create_family", { family_name: familia, guardian_name: email.split("@")[0] });
  if (e2) throw e2;
  return { c, familyId };
}

const ana = await responsavel(`ana.${sufixo}@spike.local`, "Família Souza");
const caio = await responsavel(`caio.${sufixo}@spike.local`, "Família Lima");

async function crianca(dono, nome, pin) {
  const { data, error } = await dono.c
    .from("children")
    .insert({ family_id: dono.familyId, name: nome, birth_date: "2017-03-10" })
    .select()
    .single();
  if (error) throw error;
  const { error: e2 } = await dono.c.rpc("set_child_pin", { child: data.id, pin });
  if (e2) throw e2;
  const { data: tarefa, error: e3 } = await dono.c
    .from("tasks")
    .insert({ family_id: dono.familyId, child_id: data.id, title: `Tarefa de ${nome}`, icon: "mochila", skill: "organizacao", recurrence: { tipo: "diaria" }, period: "manha" })
    .select()
    .single();
  if (e3) throw e3;
  return { ...data, tarefa };
}

const lia = await crianca(ana, "Lia", "1234");
const theo = await crianca(ana, "Theo", "4321");
const bia = await crianca(caio, "Bia", "1111");
console.log(`Lia ${lia.id}\nTheo ${theo.id}\nBia ${bia.id}`);

// ---------------------------------------------------------------------------
console.log("\n# 1. Login anônimo\n");

const aparelho = novoCliente();
const { data: anon, error: eAnon } = await aparelho.auth.signInAnonymously();
confere("signInAnonymously cria sessão", !eAnon && !!anon.session, eAnon?.message);
const claims = JSON.parse(Buffer.from(anon.session.access_token.split(".")[1], "base64url").toString());
confere("JWT da sessão anônima: role authenticated + is_anonymous", claims.role === "authenticated" && claims.is_anonymous === true, `role=${claims.role} is_anonymous=${claims.is_anonymous} exp=${claims.exp - claims.iat}s`);

{
  const { data } = await aparelho.from("tasks").select("id");
  confere("Antes do PIN, a sessão anônima não lê nada", data?.length === 0, `${data?.length} tarefas`);
}

// ---------------------------------------------------------------------------
console.log("\n# 2. PIN: tentativas e bloqueio (na Lia)\n");

for (let i = 1; i <= 5; i++) {
  const { data } = await aparelho.rpc("sign_in_child", { child: lia.id, pin: "0000" });
  console.log(`  tentativa ${i}:`, JSON.stringify(data));
}
{
  const { data } = await aparelho.rpc("sign_in_child", { child: lia.id, pin: "1234" });
  confere("Depois de 5 erros, nem o PIN certo entra (bloqueio de 15 min)", data?.ok === false && data?.motivo === "bloqueado", JSON.stringify(data));
}
{
  // Uma sessão anônima nova não zera o contador
  const outro = novoCliente();
  await outro.auth.signInAnonymously();
  const { data } = await outro.rpc("sign_in_child", { child: lia.id, pin: "1234" });
  confere("O bloqueio vale para qualquer sessão (contado por criança, no banco)", data?.motivo === "bloqueado");
}
{
  const { data: pin } = await admin.from("child_pins").select("failed_attempts, locked_until").eq("child_id", lia.id).single();
  const minutos = (new Date(pin.locked_until) - Date.now()) / 60000;
  confere("locked_until ≈ agora + 15 min", minutos > 14 && minutos <= 15, `${minutos.toFixed(1)} min`);
}
{
  const { error } = await aparelho.from("child_pins").select("*");
  const { data } = await aparelho.from("child_pins").select("*");
  confere("Sessão anônima não lê child_pins (hash do PIN)", (data ?? []).length === 0, error?.message ?? "0 linhas");
}

// ---------------------------------------------------------------------------
console.log("\n# 3. Vínculo e leitura só da própria criança (Theo)\n");

{
  const { data } = await aparelho.rpc("sign_in_child", { child: theo.id, pin: "4321" });
  confere("PIN certo vincula a sessão ao Theo", data?.ok === true, JSON.stringify(data));
}
{
  const { data } = await aparelho.from("tasks").select("child_id");
  confere("Lê só as tarefas do Theo", data?.length === 1 && data.every((t) => t.child_id === theo.id), `${data?.length} tarefa(s)`);
}
{
  const { data } = await aparelho.from("children").select("name");
  confere("Não vê a irmã (Lia) nem a outra família", data?.length === 1 && data[0].name === "Theo", JSON.stringify(data));
}
{
  const { data } = await aparelho.from("guardians").select("email");
  confere("Não lê os e-mails dos responsáveis", (data ?? []).length === 0, `${data?.length} linhas`);
}

// ---------------------------------------------------------------------------
console.log("\n# 4. Escrita: só pelas RPCs da criança; nenhuma RPC de responsável\n");

let conclusaoTheo;
{
  const { data, error } = await aparelho.rpc("submit_task", { task: theo.tarefa.id });
  conclusaoTheo = data;
  confere("submit_task da própria tarefa funciona", !error && data?.status === "aguardando", error?.message);
  const { data: de_novo } = await aparelho.rpc("submit_task", { task: theo.tarefa.id });
  confere("Repetir submit_task devolve a mesma conclusão", de_novo?.id === data?.id);
}
{
  const { error } = await aparelho.rpc("submit_task", { task: lia.tarefa.id });
  confere("submit_task na tarefa da irmã é recusado", !!error, error?.message);
}
{
  const { error } = await aparelho.rpc("approve_completion", { completion: conclusaoTheo.id, level: "sozinho" });
  confere("Criança não aprova (approve_completion → so_responsavel)", error?.message === "so_responsavel", error?.message);
}
{
  const { data } = await aparelho.from("task_completions").update({ status: "aprovada" }).eq("id", conclusaoTheo.id).select();
  confere("Criança não aprova por update direto (RLS: 0 linhas)", (data ?? []).length === 0);
}
{
  const { error } = await aparelho.from("tasks").insert({ family_id: ana.familyId, child_id: theo.id, title: "x", icon: "x", skill: "casa", recurrence: {}, period: "manha" });
  confere("Criança não cria tarefa", !!error, error?.message);
}
{
  const { error } = await aparelho.rpc("set_child_pin", { child: theo.id, pin: "9999" });
  confere("Criança não troca o PIN", error?.message === "so_responsavel", error?.message);
}
{
  const { error } = await aparelho.rpc("create_family", { family_name: "Invasora", guardian_name: "x" });
  confere("Sessão anônima não vira responsável (create_family falha)", !!error, error?.message);
}
{
  const { error } = await ana.c.rpc("sign_in_child", { child: theo.id, pin: "4321" });
  confere("Sessão de responsável não é rebaixada para criança", error?.message === "sessao_nao_anonima", error?.message);
}

// ---------------------------------------------------------------------------
console.log("\n# 5. Realtime respeita a RLS\n");

const recebidos = { ana: [], theo: [], caio: [] };
function ouvir(cliente, quem) {
  return new Promise((resolve) => {
    cliente
      .channel(`fila-${quem}-${sufixo}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "task_completions" }, (p) => recebidos[quem].push(p.new?.child_id ?? p.old?.id))
      .subscribe((status) => status === "SUBSCRIBED" && resolve());
  });
}
// O Realtime usa o token do cliente; a sessão anônima precisa passá-lo também
await Promise.all([ouvir(ana.c, "ana"), ouvir(aparelho, "theo"), ouvir(caio.c, "caio")]);
// Logo depois do `supabase start`, o Realtime ainda cria o slot de replicação: dá um tempo
await esperar(3000);
await ana.c.from("task_completions").insert({ family_id: ana.familyId, task_id: lia.tarefa.id, child_id: lia.id, date: new Date().toISOString().slice(0, 10) });
await aparelho.rpc("approve_completion", { completion: conclusaoTheo.id, level: "sozinho" }); // falha, não gera evento
await ana.c.rpc("approve_completion", { completion: conclusaoTheo.id, level: "sozinho" });
await esperar(3000);
confere("Responsável recebe os eventos da família", recebidos.ana.length >= 2, JSON.stringify(recebidos.ana));
confere("Theo recebe só os eventos dele", recebidos.theo.length >= 1 && recebidos.theo.every((id) => id === theo.id), JSON.stringify(recebidos.theo));
confere("Outra família não recebe nada", recebidos.caio.length === 0, JSON.stringify(recebidos.caio));

// ---------------------------------------------------------------------------
console.log("\n# 6. Dois responsáveis aprovam juntos (prévia do ADR-004)\n");

{
  const { data: c } = await ana.c.from("task_completions").select("id").eq("child_id", lia.id).single();
  const segundo = novoCliente();
  await segundo.auth.signInWithPassword({ email: `ana.${sufixo}@spike.local`, password: "senha-do-spike-123" });
  const [r1, r2] = await Promise.all([
    ana.c.rpc("approve_completion", { completion: c.id, level: "sozinho" }),
    segundo.rpc("approve_completion", { completion: c.id, level: "com_ajuda" }),
  ]);
  const sucessos = [r1, r2].filter((r) => !r.error).length;
  confere("Só uma das duas aprovações simultâneas passa", sucessos === 1, [r1, r2].map((r) => r.error?.message ?? "ok").join(" / "));
}

// ---------------------------------------------------------------------------
console.log("\n# 7. Validade e saída\n");

{
  const { error } = await aparelho.auth.refreshSession();
  const { data } = await aparelho.from("tasks").select("id");
  confere("Renovar o token mantém o vínculo (mesmo auth.uid)", !error && data?.length === 1, error?.message);
}
{
  const { data: s } = await aparelho.auth.getSession();
  await admin.from("child_sessions").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("auth_uid", s.session.user.id);
  const { data } = await aparelho.from("tasks").select("id");
  confere("Vínculo vencido: a sessão volta a não ler nada (token ainda válido)", data?.length === 0, `${data?.length} tarefas`);
  await aparelho.rpc("sign_in_child", { child: theo.id, pin: "4321" });
}
{
  await aparelho.rpc("sign_out_child");
  const { data } = await aparelho.from("tasks").select("id");
  confere("sign_out_child desfaz o vínculo", data?.length === 0);
  const { error } = await aparelho.auth.signOut();
  confere("signOut da sessão anônima", !error, error?.message);
}

// ---------------------------------------------------------------------------
console.log("\n# 8. Taxa de login anônimo (por IP, padrão 30/h)\n");

{
  let feitos = 0;
  let erro;
  for (let i = 0; i < 40; i++) {
    const { error } = await novoCliente().auth.signInAnonymously();
    if (error) {
      erro = error;
      break;
    }
    feitos++;
  }
  // Informativo: o Auth só limita por IP quando sabe o IP (cabeçalho do proxy). No local não há,
  // então o limite configurado (GOTRUE_RATE_LIMIT_ANONYMOUS_USERS=30) não é aplicado.
  // No projeto hospedado vale 30/h por IP (Auth → Rate Limits).
  console.log(`ℹ ${feitos + 2} logins anônimos seguidos; ${erro ? `erro ${erro.status}: ${erro.message}` : "nenhum limite aplicado no Supabase local"}`);
}

// ---------------------------------------------------------------------------
const falhas = resultados.filter((r) => !r.ok);
console.log(`\n${resultados.length - falhas.length}/${resultados.length} verificações passaram`);
process.exit(falhas.length ? 1 : 0);
