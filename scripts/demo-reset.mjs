// Recria a família de exemplo no Supabase local, do zero: `pnpm demo:reset`.
// Usa só a chave pública e as mesmas RPCs do app; não precisa da service_role.
import { execSync } from "node:child_process";

// Conta que só existe no banco local. A do avaliador fica fora do repositório.
const CONTA = { email: "ana@example.com", password: "taskbot-local" };

function status() {
  for (const comando of ["supabase status -o json", "pnpm dlx supabase status -o json"]) {
    try {
      const saida = execSync(comando, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      return JSON.parse(saida.slice(saida.indexOf("{"), saida.lastIndexOf("}") + 1));
    } catch {
      continue;
    }
  }
  throw new Error("Supabase local parado. Rode `pnpm dlx supabase start` antes.");
}

const { API_URL: url, ANON_KEY, PUBLISHABLE_KEY } = status();
const chave = ANON_KEY ?? PUBLISHABLE_KEY;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("Este script só roda no Supabase local.");

async function pedir(caminho, corpo, token = chave) {
  const r = await fetch(url + caminho, {
    method: corpo ? "POST" : "GET",
    headers: { apikey: chave, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: corpo && JSON.stringify(corpo),
  });
  const texto = await r.text();
  if (!r.ok) throw new Error(`${caminho}: ${r.status} ${texto}`);
  return texto ? JSON.parse(texto) : null;
}

const entrar = () => pedir("/auth/v1/token?grant_type=password", CONTA).then((s) => s.access_token, () => null);

const anterior = await entrar();
if (anterior) {
  const [ana] = await pedir("/rest/v1/guardians?select=family_id", null, anterior);
  // Leva junto as contas da família, inclusive esta
  if (ana) await pedir("/rest/v1/rpc/delete_family", { family: ana.family_id }, anterior);
}
const token = (await entrar()) ?? (await pedir("/auth/v1/signup", { ...CONTA, data: { nome: "Ana" } })).access_token;
if (!token) throw new Error("O cadastro não abriu sessão: confira `enable_confirmations = false` em supabase/config.toml.");
await pedir("/rest/v1/rpc/load_example_family", { guardian_name: "Ana" }, token);

console.log(`Família Souza pronta no Supabase local.
Responsável: ${CONTA.email} · senha ${CONTA.password}
Lia e Theo: PIN 1234`);
