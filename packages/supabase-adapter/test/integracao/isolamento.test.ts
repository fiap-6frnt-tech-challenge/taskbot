import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cliente, darPecas, erro, limpar, linhas, novaCrianca, novaFamilia, servico, sessaoAnonima, type Responsavel } from "./apoio";
import {
  escritasAceitas, familiaCompleta, lerDaFamilia, retrato, RPCS_DA_CRIANCA, RPCS_DE_SESSAO, rpcsDoResponsavel, TABELAS, VIEWS,
  type FamiliaCompleta,
} from "./familia";

let a: FamiliaCompleta;
let bia: Responsavel;

beforeAll(async () => {
  [a, bia] = await Promise.all([familiaCompleta(), novaFamilia("Bia")]);
  await darPecas(bia, await novaCrianca(bia, "Bento"), 2);
});
afterAll(limpar);

const vazou = (vistas: [string, unknown[] | "negado"][]) => vistas.filter(([, v]) => v !== "negado" && v.length > 0).map(([t]) => t);

describe("catálogo", () => {
  it("cobre todas as tabelas e views do schema public", async () => {
    const nomes = await servico`select table_name from information_schema.tables where table_schema = 'public' order by table_name`;
    expect(nomes.map((n) => n.table_name)).toEqual([...TABELAS, ...VIEWS].sort());
  });

  it("cobre todas as funções que a sessão chama", async () => {
    const nomes = await servico`
      select distinct p.proname from pg_proc p
       where p.pronamespace = 'public'::regnamespace and has_function_privilege('authenticated', p.oid, 'execute')
       order by p.proname`;
    const catalogo = [...rpcsDoResponsavel(), ...RPCS_DA_CRIANCA, ...RPCS_DE_SESSAO].map(([rpc]) => rpc);
    expect(nomes.map((n) => n.proname)).toEqual([...new Set(catalogo)].sort());
  });

  it("a família A tem linhas em todas as tabelas, e a Ana lê as dela", async () => {
    const retratoA = await retrato(a.ana.familyId);
    expect(Object.entries(retratoA).filter(([, valor]) => valor.startsWith("0:")).map(([t]) => t)).toEqual([]);
    for (const tabela of [...TABELAS, ...VIEWS]) {
      const vistas = await linhas(lerDaFamilia(a.ana.db, tabela, a));
      if (tabela === "child_pins" || tabela === "child_sessions") expect(vistas, tabela).toBe("negado");
      else expect((vistas as unknown[]).length, tabela).toBeGreaterThan(0);
    }
  });
});

describe("isolamento entre famílias", () => {
  it("P07 e P08 · o responsável B não lê nenhuma linha da família A, nem nas views", async () => {
    const vistas = await Promise.all([...TABELAS, ...VIEWS].map(async (t) => [t, await linhas(lerDaFamilia(bia.db, t, a))] as [string, unknown[] | "negado"]));
    expect(vazou(vistas)).toEqual([]);
  });

  it("P07 · o responsável B não grava na família A: insert recusado, update e delete em 0 linhas, RPCs com fora_da_familia", async () => {
    const antes = await retrato(a.ana.familyId);
    const aceitas = await escritasAceitas(bia.db, a, bia.id);
    for (const [rpc, args] of rpcsDoResponsavel(a)) {
      const resposta = await erro(bia.db.rpc(rpc, args));
      if (resposta?.message !== "fora_da_familia") aceitas.push(`${rpc}: ${resposta?.message ?? "aceita"}`);
    }
    expect(aceitas).toEqual([]);
    expect(await retrato(a.ana.familyId)).toEqual(antes);
  });

  it("P07 · pelo adaptador, aprovar e decidir a troca de outra família devolvem fora_da_familia", async () => {
    await expect(bia.deps.approvals.approve({ guardianId: bia.id, occurrenceId: a.lia.ocorrencia, autonomy: "sozinho" }))
      .rejects.toMatchObject({ code: "fora_da_familia" });
    await expect(bia.deps.redemptionCommands.decide({ guardianId: bia.id, redemptionId: a.lia.pedido, approve: true }))
      .rejects.toMatchObject({ code: "fora_da_familia" });
  });
});

describe("sem vínculo", () => {
  it("P01 · a sessão anônima sem vínculo não lê nenhuma tabela, nem child_pins", async () => {
    const { db } = await sessaoAnonima();
    const vistas = await Promise.all([...TABELAS, ...VIEWS].map(async (t) => [t, await linhas(db.from(t).select("*"))] as [string, unknown[] | "negado"]));
    expect(vazou(vistas)).toEqual([]);
  });

  it("P06 · a chave anon, sem sessão, não executa nenhuma RPC nem lê tabela", async () => {
    const db = cliente();
    const executadas: string[] = [];
    for (const [rpc, args] of [...rpcsDoResponsavel(), ...RPCS_DA_CRIANCA, ...RPCS_DE_SESSAO]) {
      const resposta = await erro(db.rpc(rpc, args));
      if (resposta?.code !== "42501") executadas.push(`${rpc}: ${resposta?.message ?? "executou"}`);
    }
    expect(executadas).toEqual([]);
    const vistas = await Promise.all([...TABELAS, ...VIEWS].map(async (t) => [t, await linhas(db.from(t).select("*"))] as const));
    expect(vistas.filter(([, v]) => v !== "negado").map(([t]) => t)).toEqual([]);
  });
});
