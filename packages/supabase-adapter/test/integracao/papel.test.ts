import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { emailDeTeste, erro, limpar, linhas, numero, PIN, servico } from "./apoio";
import { escritasAceitas, familiaCompleta, retrato, RPCS_DA_CRIANCA, rpcsDoResponsavel, type FamiliaCompleta } from "./familia";

let f: FamiliaCompleta;

beforeAll(async () => {
  f = await familiaCompleta();
});
afterAll(limpar);

const DA_CRIANCA = [
  "children", "tasks", "task_completions", "occurrence_exceptions", "day_orders", "piece_ledger", "achievements",
  "redemptions", "school_events", "child_balances", "child_skill_xp",
];

describe("o que a criança lê", () => {
  it("P02 · Lia lê o perfil, as tarefas, ocorrências, exceções, lançamentos, conquistas, pedidos e agenda dela, e nada do Theo", async () => {
    const vistas: Record<string, [number, number]> = {};
    for (const tabela of DA_CRIANCA) {
      const coluna = tabela === "children" ? "id" : "child_id";
      const dela = await linhas(f.lia.db.from(tabela).select("*").eq(coluna, f.lia.id));
      const doIrmao = await linhas(f.lia.db.from(tabela).select("*").eq(coluna, f.theo.id));
      vistas[tabela] = [dela === "negado" ? -1 : dela.length, doIrmao === "negado" ? 0 : doIrmao.length];
    }
    expect(Object.entries(vistas).filter(([, [dela]]) => dela < 1).map(([t]) => t), "lê o que é dela").toEqual([]);
    expect(Object.entries(vistas).filter(([, [, irmao]]) => irmao > 0).map(([t]) => t), "não lê o irmão").toEqual([]);
  });

  it("P03 · Lia não lê responsáveis, convites, alertas nem histórico", async () => {
    for (const tabela of ["guardians", "guardian_invites", "alerts", "activity_log"]) {
      const vistas = await linhas(f.lia.db.from(tabela).select("*"));
      expect(vistas === "negado" || vistas.length === 0, tabela).toBe(true);
    }
  });

  it("P08 · child_balances e child_skill_xp mostram à Lia só as linhas dela", async () => {
    const saldos = await linhas(f.lia.db.from("child_balances").select("*"));
    expect(saldos).toEqual([expect.objectContaining({ child_id: f.lia.id })]);
    const pontos = await linhas(f.lia.db.from("child_skill_xp").select("*"));
    expect(pontos).toHaveLength(4);
    expect(pontos).toEqual(Array(4).fill(expect.objectContaining({ child_id: f.lia.id })));
  });
});

describe("o que a criança grava", () => {
  it("P04 · Lia não grava direto em nenhuma tabela: insert recusado, update e delete em 0 linhas", async () => {
    const antes = await retrato(f.ana.familyId);
    expect(await escritasAceitas(f.lia.db, f, f.lia.authId)).toEqual([]);
    expect(await retrato(f.ana.familyId)).toEqual(antes);
  });

  it("P05 · Lia chama cada RPC de responsável e recebe so_responsavel; Ana chama cada RPC da criança e recebe so_crianca", async () => {
    const antes = await retrato(f.ana.familyId);
    const erradas: string[] = [];
    for (const [rpc, args] of [...rpcsDoResponsavel(f), ["create_invite", { invite_email: emailDeTeste("Lia") }] as const]) {
      const resposta = await erro(f.lia.db.rpc(rpc, args));
      if (resposta?.message !== "so_responsavel") erradas.push(`Lia → ${rpc}: ${resposta?.message ?? "aceita"}`);
    }
    for (const [rpc, args] of RPCS_DA_CRIANCA) {
      const resposta = await erro(f.ana.db.rpc(rpc, args));
      if (resposta?.message !== "so_crianca") erradas.push(`Ana → ${rpc}: ${resposta?.message ?? "aceita"}`);
    }
    expect(erradas).toEqual([]);
    expect(await retrato(f.ana.familyId)).toEqual(antes);
  });

  it("não aprova a própria tarefa, não edita tarefa e não altera o saldo", async () => {
    const saldo = () => numero(servico`select available from public.child_balances where child_id = ${f.lia.id}`);
    const antes = await saldo();
    await expect(f.lia.deps.approvals.approve({ guardianId: f.lia.authId, occurrenceId: f.lia.ocorrencia, autonomy: "sozinho" }))
      .rejects.toMatchObject({ code: "sem_permissao" });
    const tarefa = await f.ana.deps.tasksV2.findById(f.lia.tarefa);
    await expect(f.lia.deps.tasksV2.replaceVersion(1, tarefa!, { ...tarefa!, pieces: 10 })).rejects.toMatchObject({ code: "sem_permissao" });
    await expect(f.lia.deps.redemptionCommands.decide({ guardianId: f.lia.authId, redemptionId: f.lia.pedido, approve: false }))
      .rejects.toMatchObject({ code: "sem_permissao" });
    expect(await saldo()).toBe(antes);
    expect(await f.ana.deps.occurrences.findById(f.lia.ocorrencia)).toMatchObject({ status: "aguardando" });
    expect(await f.ana.deps.tasksV2.findById(f.lia.tarefa)).toMatchObject({ pieces: 3, version: 1 });
  });
});

describe("sessão de criança e de responsável", () => {
  it("P10 · sign_in_child com a sessão de um responsável devolve sessao_nao_anonima", async () => {
    expect(await erro(f.ana.db.rpc("sign_in_child", { child: f.lia.id, pin: PIN }))).toMatchObject({ message: "sessao_nao_anonima" });
  });

  it("P10 · create_family e accept_invite com a sessão da Lia são recusados", async () => {
    const convite = await f.ana.deps.invites.create(f.ana.id, emailDeTeste("Lia"));
    expect(await erro(f.lia.db.rpc("create_family", { family_name: "Família da Lia", guardian_name: "Lia" }))).toMatchObject({ message: "so_responsavel" });
    expect(await erro(f.lia.db.rpc("accept_invite", { invite_code: convite.code, guardian_name: "Lia" }))).toMatchObject({ message: "so_responsavel" });
    expect(await numero(servico`select count(*) from public.guardians where id = ${f.lia.authId}`)).toBe(0);
    expect(await f.lia.deps.childSession.currentChildId()).toBe(f.lia.id);
  });
});
