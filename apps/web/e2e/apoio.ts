import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { supabaseLocal } from "./supabase-local";

export interface ResponsavelDeTeste {
  email: string;
  senha: string;
  crianca: string;
  /** PIN da criança, para a área da criança. */
  pin: string;
}

/** Cada teste ganha uma família nova (responsável e uma criança com PIN), criada pela API do Supabase local. */
export const test = base.extend<{ responsavel: ResponsavelDeTeste }>({
  responsavel: async ({}, usar) => {
    const { url, chave } = supabaseLocal();
    const db = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
    const email = `ana.${crypto.randomUUID().slice(0, 8)}@e2e.test`;
    const senha = "senha-de-teste";
    const conta = await db.auth.signUp({ email, password: senha });
    if (conta.error) throw conta.error;
    if (!conta.data.session) throw new Error("Cadastro sem sessão: confira auth.email.enable_confirmations = false");
    const familia = await db.rpc("create_family", { family_name: "Família da Ana", guardian_name: "Ana" });
    if (familia.error) throw familia.error;
    const crianca = await db.from("children").insert({ family_id: familia.data, name: "Lia", birth_date: "2017-03-10" }).select("id").single();
    if (crianca.error) throw crianca.error;
    const pin = "2468";
    const definido = await db.rpc("set_child_pin", { child: crianca.data.id, pin });
    if (definido.error) throw definido.error;
    await usar({ email, senha, crianca: "Lia", pin });
  },
});

export { expect };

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
