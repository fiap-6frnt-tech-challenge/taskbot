// SPIKE B — prova da sessão no Next 16 (proxy.ts + @supabase/ssr + Server Actions).
//
// Modo Supabase (Supabase local rodando, build com as variáveis):
//   node apps/web/spike/sessao-no-next.mjs supabase http://localhost:3100
// Modo demonstração (build sem variáveis):
//   node apps/web/spike/sessao-no-next.mjs demo http://localhost:3101
//
// Os formulários são enviados como um navegador sem JavaScript: os campos ocultos que o React
// gera para as Server Actions ($ACTION_*) vão junto, e o Next responde com 303 e Set-Cookie.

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
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const [modo = "supabase", BASE = "http://localhost:3100"] = process.argv.slice(2);
const resultados = [];
function confere(nome, ok, detalhe = "") {
  resultados.push({ nome, ok });
  console.log(`${ok ? "✔" : "✘"} ${nome}${detalhe ? ` — ${detalhe}` : ""}`);
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
// O React separa textos vizinhos com <!-- --> no HTML ("Olá, <!-- -->Ana")
const texto = (html) => html.replaceAll("<!-- -->", "");
/** Sessão do @supabase/ssr: cookie sb-<ref>-auth-token, ou em pedaços .0, .1... (não os -code-verifier do PKCE) */
const cookieDaSessao = (jar) =>
  [...jar]
    .filter(([n]) => /^sb-[^-]+-auth-token(\.\d+)?$/.test(n))
    .sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
    .map(([, v]) => v)
    .join("") || undefined;

/** Um "navegador": guarda os cookies e segue só os redirecionamentos que pedirmos. */
function navegador() {
  const jar = new Map();
  const guardar = (resposta) => {
    for (const linha of resposta.headers.getSetCookie()) {
      const [par] = linha.split(";");
      const i = par.indexOf("=");
      const nome = par.slice(0, i);
      const valor = par.slice(i + 1);
      if (!valor || /max-age=0/i.test(linha) || /expires=thu, 01 jan 1970/i.test(linha)) jar.delete(nome);
      else jar.set(nome, valor);
    }
  };
  const cookie = () => [...jar].map(([n, v]) => `${n}=${v}`).join("; ");
  return {
    jar,
    async get(caminho) {
      const r = await fetch(BASE + caminho, { redirect: "manual", headers: { cookie: cookie() } });
      guardar(r);
      return { status: r.status, location: r.headers.get("location"), html: await r.text(), setCookie: r.headers.getSetCookie() };
    },
    /** Envia o n-ésimo formulário da página com os campos dados (mais os ocultos do React). */
    async enviar(caminho, indice, campos) {
      const pagina = await this.get(caminho);
      const forms = [...pagina.html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)];
      const form = forms[indice];
      if (!form) throw new Error(`formulário ${indice} não encontrado em ${caminho}`);
      const corpo = new FormData();
      for (const m of form[1].matchAll(/<input\b[^>]*type="hidden"[^>]*>/g)) {
        const nome = m[0].match(/name="([^"]*)"/)?.[1];
        const valor = m[0].match(/value="([^"]*)"/)?.[1] ?? "";
        if (nome && !(nome in campos)) corpo.append(nome, valor.replaceAll("&quot;", '"').replaceAll("&amp;", "&"));
      }
      for (const [k, v] of Object.entries(campos)) corpo.append(k, v);
      const r = await fetch(BASE + caminho, { method: "POST", body: corpo, redirect: "manual", headers: { cookie: cookie() } });
      guardar(r);
      return { status: r.status, location: r.headers.get("location"), html: await r.text() };
    },
  };
}

// ---------------------------------------------------------------------------
if (modo === "demo") {
  console.log("\n# Modo demonstração (sem variáveis)\n");
  const b = navegador();
  const painel = await b.get("/painel");
  confere("/painel abre sem login no modo demonstração", painel.status === 200, `status ${painel.status}`);
  const inicio = await b.get("/");
  confere("A página inicial mostra o selo do modo demonstração", inicio.html.includes("Modo demonstração"));
  const fila = await b.get("/fila");
  const antes = [...fila.html.matchAll(/data-conclusao="([^"]+)"/g)].length;
  if (antes > 0) {
    await b.enviar("/fila", 1, {});
    const depois = [...(await b.get("/fila")).html.matchAll(/data-conclusao="([^"]+)"/g)].length;
    confere("Server Action aprova no container em memória (estado do processo)", depois === antes - 1, `${antes} → ${depois}`);
  } else {
    confere("Fila em memória abre", fila.status === 200, "fila vazia nos dados de demonstração");
  }
  fecha();
}

// ---------------------------------------------------------------------------
const env = Object.fromEntries(
  statusDoSupabase()
    .split(/\r?\n/)
    .map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
const URL = env.API_URL;
const ANON = env.ANON_KEY ?? env.PUBLISHABLE_KEY;
if (!/127\.0\.0\.1|localhost/.test(URL ?? "")) throw new Error("O spike só roda contra o Supabase local");
const sufixo = Date.now().toString(36);

console.log("\n# 1. Sem sessão\n");
{
  const b = navegador();
  const r = await b.get("/painel");
  confere("/painel sem sessão → 307 para /entrar?voltar=/painel", r.status === 307 && r.location?.includes("/entrar?voltar=%2Fpainel"), `${r.status} ${r.location}`);
  const e = await b.get("/entrar");
  confere("/entrar abre", e.status === 200);
}

console.log("\n# 2. Cadastro e login por Server Action\n");
const ana = navegador();
const emailAna = `ana.${sufixo}@spike.local`;
{
  const r = await ana.enviar("/entrar", 1, { nome: "Ana", familia: "Família Souza", email: emailAna, senha: "senha-do-spike-123" });
  const cookies = [...ana.jar.keys()].filter((n) => n.startsWith("sb-"));
  confere("Cadastro: 303 para /painel e cookie de sessão", r.status === 303 && r.location === "/painel" && cookieDaSessao(ana.jar) !== undefined, `${r.status} ${r.location} cookies=${cookies.join(",")}`);
  const p = await ana.get("/painel");
  confere("Com a sessão, /painel renderiza o responsável da sessão", p.status === 200 && texto(p.html).includes("Olá, Ana"), `status ${p.status}`);
}
{
  const outro = navegador();
  const r = await outro.enviar("/entrar", 0, { email: emailAna, senha: "senha-errada-123", voltar: "/fila" });
  confere("Senha errada: mensagem única, sem dizer se o e-mail existe", r.status === 200 && r.html.includes("E-mail ou senha não conferem"), `status ${r.status}`);
  const r2 = await outro.enviar("/entrar", 0, { email: emailAna, senha: "senha-do-spike-123", voltar: "/fila" });
  confere("Login respeita o ?voltar= (só caminho interno)", r2.status === 303 && r2.location === "/fila", `${r2.status} ${r2.location}`);
  const r3 = await navegador().enviar("/entrar", 0, { email: emailAna, senha: "senha-do-spike-123", voltar: "//exemplo.com" });
  confere("?voltar= externo cai no /painel (sem redirecionamento aberto)", r3.location === "/painel", r3.location);
  // O navegador lê "/\exemplo.com" como "//exemplo.com"
  const r4 = await navegador().enviar("/entrar", 0, { email: emailAna, senha: "senha-do-spike-123", voltar: "/\\exemplo.com" });
  confere("?voltar=/\\exemplo.com também cai no /painel", r4.location === "/painel", r4.location);
}

console.log("\n# 3. Server Action que grava (approveCompletion com o container da requisição)\n");
// Dados de teste: a própria Ana cria criança, tarefa e conclusão pela API, como faria o app
const db = createClient(URL, ANON, { auth: { persistSession: false } });
await db.auth.signInWithPassword({ email: emailAna, password: "senha-do-spike-123" });
const { data: g } = await db.from("guardians").select("family_id").single();
const { data: crianca } = await db.from("children").insert({ family_id: g.family_id, name: "Lia", birth_date: "2017-03-10" }).select().single();
const { data: tarefa } = await db
  .from("tasks")
  .insert({ family_id: g.family_id, child_id: crianca.id, title: "Arrumar a mochila", icon: "mochila", skill: "organizacao", recurrence: { tipo: "diaria" }, period: "manha", pieces: 3 })
  .select()
  .single();
const { data: conclusao } = await db
  .from("task_completions")
  .insert({ family_id: g.family_id, task_id: tarefa.id, child_id: crianca.id, date: new Date().toISOString().slice(0, 10) })
  .select()
  .single();

{
  // Outra família tenta aprovar a conclusão da Ana forjando o id no formulário
  const caio = navegador();
  await caio.enviar("/entrar", 1, { nome: "Caio", familia: "Família Lima", email: `caio.${sufixo}@spike.local`, senha: "senha-do-spike-123" });
  const fila = await caio.get("/fila");
  confere("Outra família não vê a conclusão na fila", fila.status === 200 && !fila.html.includes(conclusao.id));
  // A fila do Caio está vazia: usa o formulário de aprovar da Ana com a sessão do Caio
  const paginaAna = await ana.get("/fila");
  const formAprovar = [...paginaAna.html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)].find((m) => m[1].includes(conclusao.id));
  const corpo = new FormData();
  for (const m of formAprovar[1].matchAll(/<input\b[^>]*type="hidden"[^>]*>/g)) {
    corpo.append(m[0].match(/name="([^"]*)"/)[1], (m[0].match(/value="([^"]*)"/)?.[1] ?? "").replaceAll("&quot;", '"'));
  }
  const cookieCaio = [...caio.jar].map(([n, v]) => `${n}=${v}`).join("; ");
  const r = await fetch(BASE + "/fila", { method: "POST", body: corpo, redirect: "manual", headers: { cookie: cookieCaio } });
  const { data: c } = await db.from("task_completions").select("status").eq("id", conclusao.id).single();
  confere("Id forjado de outra família não aprova (RLS na leitura do caso de uso)", c.status === "aguardando", `status http ${r.status}, conclusão ${c.status}`);
}
{
  const fila = await ana.get("/fila");
  confere("A fila da Ana mostra a conclusão", fila.html.includes(conclusao.id));
  const indice = [...fila.html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)].findIndex((m) => m[1].includes(conclusao.id));
  const r = await ana.enviar("/fila", indice, {});
  const { data: c } = await db.from("task_completions").select("status, approved_by, autonomy").eq("id", conclusao.id).single();
  const { data: lia } = await db.from("children").select("pieces").eq("id", crianca.id).single();
  confere("Aprovar grava no banco com o responsável da sessão", c.status === "aprovada" && !!c.approved_by && lia.pieces === 3, `http ${r.status}, ${JSON.stringify(c)}, peças=${lia.pieces}`);
}

console.log("\n# 4. Sessão anônima (criança) não entra na área dos pais\n");
{
  const jar = new Map();
  const ssr = createServerClient(URL, ANON, {
    cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (l) => l.forEach(({ name, value }) => jar.set(name, value)) },
  });
  await ssr.auth.signInAnonymously();
  const cookie = [...jar].map(([n, v]) => `${n}=${v}`).join("; ");
  const r = await fetch(BASE + "/painel", { redirect: "manual", headers: { cookie } });
  confere("Cookie de sessão anônima → /painel redireciona", r.status === 307, `${r.status} ${r.headers.get("location")}`);
}

console.log("\n# 5. Renovação do token pelo proxy.ts\n");
{
  const antes = cookieDaSessao(ana.jar);
  const jwt = JSON.parse(Buffer.from(decodeURIComponent(antes).replace(/^base64-/, ""), "base64").toString()).access_token;
  const { exp, iat } = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString());
  const espera = exp * 1000 - Date.now() + 2000;
  console.log(`  token vale ${exp - iat}s; esperando ${(espera / 1000).toFixed(0)}s para vencer...`);
  if (espera < 5 * 60_000) {
    await esperar(Math.max(espera, 0));
    const p = await ana.get("/painel");
    const depois = cookieDaSessao(ana.jar);
    const estado = !depois ? "apagado" : depois !== antes ? "renovado" : "igual";
    const gravados = p.setCookie.map((l) => l.split(";")[0].replace(/=(.{0,8}).*$/, (_, v) => (v ? "=…" : "=(vazio)"))).join(", ");
    confere("Token vencido: o proxy renova, grava o cookie novo e a página abre", p.status === 200 && texto(p.html).includes("Olá, Ana") && estado === "renovado", `status ${p.status}${p.location ? ` ${p.location}` : ""}, cookie ${estado}; Set-Cookie: ${gravados || "nenhum"}`);
  } else {
    confere("Renovação do token (pulado: jwt_expiry longo demais para esperar)", true, "rode com [auth] jwt_expiry curto");
  }
}

console.log("\n# 6. Sair\n");
{
  await ana.enviar("/painel", 0, {});
  const r = await ana.get("/painel");
  confere("Depois de sair, /painel volta a redirecionar", r.status === 307, `${r.status}`);
}

fecha();

function fecha() {
  const falhas = resultados.filter((r) => !r.ok);
  console.log(`\n${resultados.length - falhas.length}/${resultados.length} verificações passaram`);
  process.exit(falhas.length ? 1 : 0);
}
