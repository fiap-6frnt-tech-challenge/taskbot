import { execSync } from "node:child_process";
import path from "node:path";

// O Playwright carrega a web como CommonJS: __dirname, e não import.meta
const RAIZ = path.join(__dirname, "../../..");

/** Endereço e chave pública do Supabase local. Recusa qualquer outro host: o E2E cria contas de verdade. */
export function supabaseLocal(): { url: string; chave: string } {
  // Na CI, a CLI vem do supabase/setup-cli; na máquina, do pnpm dlx
  for (const comando of ["supabase status -o json", "pnpm dlx supabase status -o json"]) {
    let saida: string;
    try {
      saida = execSync(comando, { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      continue;
    }
    const status = JSON.parse(saida.slice(saida.indexOf("{"), saida.lastIndexOf("}") + 1));
    const url: string | undefined = status.API_URL;
    const chave: string | undefined = status.ANON_KEY ?? status.PUBLISHABLE_KEY;
    if (!url || !chave) throw new Error("`supabase status` não devolveu API_URL e ANON_KEY");
    if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("O E2E só roda no Supabase local");
    return { url, chave };
  }
  throw new Error("Supabase local parado. Rode `pnpm dlx supabase start` antes do E2E.");
}
