import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    supabase: { url: string; chave: string; banco: string };
  }
}

const RAIZ = fileURLToPath(new URL("../../../../", import.meta.url));

// Na CI, a CLI vem do supabase/setup-cli; na máquina, do pnpm dlx
function statusDaCli(): Record<string, string> {
  for (const comando of ["supabase status -o json", "pnpm dlx supabase status -o json"]) {
    try {
      const saida = execSync(comando, { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      return JSON.parse(saida.slice(saida.indexOf("{"), saida.lastIndexOf("}") + 1));
    } catch {
      continue;
    }
  }
  throw new Error("Supabase local parado. Rode `pnpm dlx supabase start` antes dos testes de integração.");
}

export default async function preparar(project: TestProject) {
  const status = statusDaCli();
  const url = status.API_URL;
  const chave = status.ANON_KEY ?? status.PUBLISHABLE_KEY;
  const banco = status.DB_URL;
  if (!url || !chave || !banco) throw new Error("`supabase status` não devolveu API_URL, ANON_KEY e DB_URL");
  for (const endereco of [url, banco]) {
    if (!["127.0.0.1", "localhost"].includes(new URL(endereco).hostname)) throw new Error("Os testes de integração só rodam no Supabase local");
  }
  const saude = await fetch(`${url}/auth/v1/health`, { headers: { apikey: chave } }).catch(() => null);
  if (!saude?.ok) throw new Error(`O Auth do Supabase local não respondeu em ${url}`);
  project.provide("supabase", { url, chave, banco });
}
