import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  convidar, emailDeTeste, entrarComo, hoje, limpar, linhas, novaConta, novaFamilia, novaTarefa, novoPerfil, numero, PIN, servico,
  sessaoAnonima, type Conta, type Responsavel,
} from "./apoio";

let ana: Responsavel;

beforeAll(async () => {
  ana = await novaFamilia("Ana");
});
afterAll(limpar);

type Entrada = { ok: boolean; motivo?: string; tentativas_restantes?: number; bloqueado_ate?: string };
async function tentar(db: SupabaseClient, child: string, pin: string): Promise<Entrada> {
  const { data, error } = await db.rpc("sign_in_child", { child, pin });
  if (error) throw error;
  return data;
}
async function bloquear(child: string) {
  const { db } = await sessaoAnonima();
  for (let i = 0; i < 5; i++) await tentar(db, child, "0000");
}

describe("PIN", () => {
  it("P09 · 5 PINs errados bloqueiam por 15 minutos, e o certo não entra no bloqueio", async () => {
    const lia = await novoPerfil(ana, "Lia");
    const { deps } = await sessaoAnonima();
    for (const restantes of [4, 3, 2, 1]) expect(await deps.childSession.signIn(lia, "0000")).toEqual({ ok: false, remainingAttempts: restantes });
    const bloqueio = await deps.childSession.signIn(lia, "0000").catch((e: unknown) => e);
    expect(bloqueio).toMatchObject({ code: "pin_bloqueado" });
    const restante = new Date((bloqueio as { details: { bloqueadoAte: string } }).details.bloqueadoAte).getTime() - Date.now();
    expect(restante).toBeGreaterThan(14 * 60_000);
    expect(restante).toBeLessThanOrEqual(15 * 60_000 + 5_000);
    await expect(deps.childSession.signIn(lia, PIN)).rejects.toMatchObject({ code: "pin_bloqueado" });
    expect(await deps.childSession.currentChildId()).toBeNull();
  });

  it("P09 · o PIN certo zera o contador, e trocar de sessão anônima não zera", async () => {
    const theo = await novoPerfil(ana, "Theo");
    const [uma, outra] = await Promise.all([sessaoAnonima(), sessaoAnonima()]);
    await tentar(uma.db, theo, "0000");
    await tentar(uma.db, theo, "0000");
    expect(await tentar(outra.db, theo, "0000")).toMatchObject({ tentativas_restantes: 2 });
    expect(await tentar(outra.db, theo, PIN)).toMatchObject({ ok: true });
    expect(await tentar(uma.db, theo, "0000")).toMatchObject({ tentativas_restantes: 4 });
  });

  it("P09 · 5 tentativas em paralelo contam 5", async () => {
    const nina = await novoPerfil(ana, "Nina");
    const { db } = await sessaoAnonima();
    const respostas = await Promise.all(Array.from({ length: 5 }, () => tentar(db, nina, "0000")));
    expect(respostas.filter((r) => r.motivo === "bloqueado")).toHaveLength(1);
    expect(respostas.flatMap((r) => r.tentativas_restantes ?? []).sort()).toEqual([1, 2, 3, 4]);
    expect(await tentar(db, nina, PIN)).toMatchObject({ ok: false, motivo: "bloqueado" });
  });

  it("P12 · só o responsável da família troca o PIN, e a troca zera o bloqueio", async () => {
    const rui = await novoPerfil(ana, "Rui");
    const bia = await novaFamilia("Bia");
    await expect(bia.deps.childSession.setPin(bia.id, rui, "1357")).rejects.toMatchObject({ code: "fora_da_familia" });
    const crianca = await entrarComo("Rui", rui);
    await expect(crianca.deps.childSession.setPin(crianca.authId, rui, "1357")).rejects.toMatchObject({ code: "sem_permissao" });
    await bloquear(rui);
    const { db } = await sessaoAnonima();
    expect(await tentar(db, rui, PIN)).toMatchObject({ motivo: "bloqueado" });
    await ana.deps.childSession.setPin(ana.id, rui, "1357");
    expect(await tentar(db, rui, "1357")).toMatchObject({ ok: true, child_id: rui });
  });
});

describe("sessão da criança", () => {
  it("P11 · renovar o token mantém o vínculo; vencido, a sessão volta a não ler nada", async () => {
    const sol = await entrarComo("Sol", await novoPerfil(ana, "Sol"));
    const tarefa = await novaTarefa(ana, sol.id);
    const { data, error } = await sol.db.auth.refreshSession();
    expect(error).toBeNull();
    expect(data.user?.id).toBe(sol.authId);
    expect(await sol.deps.childSession.currentChildId()).toBe(sol.id);
    expect(await linhas(sol.db.from("tasks").select("id"))).toEqual([{ id: tarefa.id }]);

    await servico`update public.child_sessions set expires_at = now() - interval '1 second' where auth_uid = ${sol.authId}`;
    expect(await sol.deps.childSession.currentChildId()).toBeNull();
    for (const tabela of ["families", "children", "tasks", "task_completions", "piece_ledger", "child_balances"]) {
      expect(await linhas(sol.db.from(tabela).select("*")), tabela).toEqual([]);
    }
    await expect(sol.deps.execution.start(tarefa.id, hoje())).rejects.toMatchObject({ code: "sem_permissao" });
  });
});

describe("convites", () => {
  it("P14 · vencido, usado, revogado ou aberto com outro e-mail: convite_invalido com o motivo", async () => {
    const [dani, edu, fabi] = await Promise.all([novaConta("Dani"), novaConta("Edu"), novaConta("Fabi")]);
    const [vencido, usado, revogado, deOutro] = await Promise.all(
      [dani.email, edu.email, fabi.email, emailDeTeste("Gil")].map((email) => ana.deps.invites.create(ana.id, email)));
    await servico`update public.guardian_invites set expires_at = now() - interval '1 minute' where id = ${vencido!.id}`;
    await servico`update public.guardian_invites set accepted_at = now() where id = ${usado!.id}`;
    await ana.deps.invites.revoke(ana.id, revogado!.id);

    const aceitar = (conta: Conta, code: string) => conta.deps.invites.accept({ guardianId: conta.id, email: conta.email, name: conta.nome, code });
    await expect(aceitar(dani, vencido!.code)).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "vencido" } });
    await expect(aceitar(edu, usado!.code)).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "usado" } });
    await expect(aceitar(fabi, revogado!.code)).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "revogado" } });
    await expect(aceitar(dani, deOutro!.code)).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "outro_email" } });
    expect(await numero(servico`select count(*) from public.guardians where id in ${servico([dani.id, edu.id, fabi.id])}`)).toBe(0);
  });

  it("P14 · o convite válido põe o segundo responsável na família", async () => {
    const caio = await convidar(ana, "Caio");
    expect(await caio.deps.guardians.findById(caio.id)).toMatchObject({ familyId: ana.familyId, name: "Caio" });
    expect(await linhas(caio.db.from("families").select("id"))).toEqual([{ id: ana.familyId }]);
  });
});

describe("limpeza dos anônimos", () => {
  it("P15 · apaga o anônimo sem vínculo criado há mais de 7 dias e mantém o que tem vínculo válido", async () => {
    const semVinculo = await sessaoAnonima();
    const comVinculo = await entrarComo("Duda", await novoPerfil(ana, "Duda"));
    const recente = await sessaoAnonima();
    await servico`update auth.users set created_at = now() - interval '8 days' where id in ${servico([semVinculo.authId, comVinculo.authId])}`;
    await servico`select private.delete_stale_anonymous_users()`;
    const ficaram = await servico`select id from auth.users where id in ${servico([semVinculo.authId, comVinculo.authId, recente.authId])}`;
    expect(ficaram.map((u) => u.id).sort()).toEqual([comVinculo.authId, recente.authId].sort());
  });
});
