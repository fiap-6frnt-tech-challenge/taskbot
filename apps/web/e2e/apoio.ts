import AxeBuilder from "@axe-core/playwright";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { supabaseLocal } from "./supabase-local";

export interface FamiliaDeTeste {
  email: string;
  senha: string;
  db: SupabaseClient;
  familyId: string;
}

export interface ResponsavelDeTeste extends FamiliaDeTeste {
  crianca: string;
  criancaId: string;
  /** PIN da criança, para a área da criança. */
  pin: string;
}

export const PIN = "2468";

function cliente() {
  const { url, chave } = supabaseLocal();
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}

function semErro<T>(r: { data: T; error: null } | { data: null; error: Error }): T {
  if (r.error) throw r.error;
  return r.data;
}

export function nascimentoNoAtelie() {
  const hoje = new Date();
  return `${hoje.getFullYear() - 8}-03-10`;
}

export function hojeNaFamilia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export const test = base.extend<{ familia: FamiliaDeTeste; responsavel: ResponsavelDeTeste; relogio: (agora: string) => Promise<void> }>({
  familia: async ({}, usar) => {
    const db = cliente();
    const email = `ana.${crypto.randomUUID().slice(0, 8)}@e2e.test`;
    const senha = "senha-de-teste";
    const conta = await db.auth.signUp({ email, password: senha });
    if (conta.error) throw conta.error;
    if (!conta.data.session) throw new Error("Cadastro sem sessão: confira auth.email.enable_confirmations = false");
    const familyId = semErro(await db.rpc("create_family", { family_name: "Família da Ana", guardian_name: "Ana" }));
    await usar({ email, senha, db, familyId });
  },
  responsavel: async ({ familia }, usar) => {
    const { data: lia, error } = await familia.db.from("children").insert({ family_id: familia.familyId, name: "Lia", birth_date: nascimentoNoAtelie() }).select("id").single();
    if (!lia) throw error;
    semErro(await familia.db.rpc("set_child_pin", { child: lia.id, pin: PIN }));
    await usar({ ...familia, crianca: "Lia", criancaId: lia.id, pin: PIN });
  },
  relogio: async ({ context, baseURL }, usar) => {
    await usar((agora) => context.addCookies([{ name: "taskbot-e2e-agora", value: agora, url: baseURL! }]));
  },
});

export { expect };

export async function sessaoDaCrianca(criancaId: string, pin = PIN) {
  const db = cliente();
  const anonima = await db.auth.signInAnonymously();
  if (anonima.error) throw anonima.error;
  const entrada = semErro(await db.rpc("sign_in_child", { child: criancaId, pin }));
  if (!entrada.ok) throw new Error("PIN recusado");
  return db;
}

export async function entrar(page: Page, { email, senha }: Pick<FamiliaDeTeste, "email" | "senha">) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/painel/);
}

export async function entregarParaACrianca(page: Page, crianca: string, pin = PIN) {
  await page.goto("/painel");
  await page.getByRole("button", { name: "Entregar para a criança" }).first().click();
  await page.getByRole("link", { name: new RegExp(crianca) }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Oi, ${crianca}! Digite seu PIN` })).toBeVisible();
  await expect(page.getByLabel("Seu PIN")).toBeFocused();
  await page.keyboard.type(pin);
  await expect(page).toHaveURL(/\/meu-dia/);
}

/** Falha com violação séria ou crítica do axe (WCAG 2.2 A e AA). */
export async function semViolacoesGraves(page: Page) {
  // Depois de navegar pelo cliente, o Next troca o título um instante depois do conteúdo
  await expect(page).toHaveTitle(/\S/);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const graves = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

/** Chega ao elemento só com Tab, como quem usa o teclado; falha se ele não estiver na ordem de foco. */
export async function tabAte(page: Page, alvo: Locator, limite = 40) {
  for (let i = 0; i < limite; i++) {
    if (await alvo.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("O elemento não recebeu foco pelo Tab");
}
