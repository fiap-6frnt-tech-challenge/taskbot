import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { expect, test as base, type Page } from "@playwright/test";
import { supabaseLocal } from "./supabase-local";

export interface ResponsavelDeTeste {
  email: string;
  senha: string;
  crianca: string;
}

/** Cada teste ganha uma família nova (responsável e uma criança), criada pela API do Supabase local. */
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
    const crianca = await db.from("children").insert({ family_id: familia.data, name: "Lia", birth_date: "2017-03-10" });
    if (crianca.error) throw crianca.error;
    await usar({ email, senha, crianca: "Lia" });
  },
});

export { expect };

/** Falha com violação séria ou crítica do axe (WCAG 2.2 A e AA). */
export async function semViolacoesGraves(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const graves = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}
