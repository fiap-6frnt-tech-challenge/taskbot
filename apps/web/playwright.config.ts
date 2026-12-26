import { defineConfig, devices } from "@playwright/test";
import { supabaseLocal } from "./e2e/supabase-local";

const CI = !!process.env.CI;
const PORTA = 3100;
const { url, chave } = supabaseLocal();

/**
 * E2E da web contra o Supabase local (S2-13). A web é construída com as variáveis do banco local,
 * em produção (`next build` + `next start`), como no deploy.
 */
export default defineConfig({
  testDir: "./e2e",
  // *.e2e.ts, e não *.spec.ts: o Vitest da web pegaria os arquivos .spec
  testMatch: "**/*.e2e.ts",
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: 2,
  timeout: 60_000,
  reporter: CI ? [["html", { open: "never" }], ["github"]] : [["html", { open: "never" }], ["list"]],
  use: {
    baseURL: `http://localhost:${PORTA}`,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && pnpm start --port ${PORTA}`,
    url: `http://localhost:${PORTA}/entrar`,
    env: { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: chave, TASKBOT_E2E: "1" },
    reuseExistingServer: !CI,
    timeout: 240_000,
  },
});
