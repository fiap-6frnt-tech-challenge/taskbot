import { afterAll, describe, expect, it } from "vitest";
import { addDays, getFamilyOverview } from "@taskbot/domain";
import { cliente, entrarComo, hoje, limpar, novaConta, novaFamilia, novoPerfil, servico, type Conta } from "./apoio";

afterAll(limpar);

async function carregar(conta: Conta, nome?: string) {
  const { error } = await conta.db.rpc("load_example_family", nome ? { guardian_name: nome } : {});
  if (error) throw error;
}
const ids = async (conta: Conta) => (await conta.db.rpc("example_children")).data as string[] | null;
const pecas = async (conta: Conta) => {
  const { children } = await getFamilyOverview(conta.deps, { guardianId: conta.id });
  return Object.fromEntries(children.map((c) => [c.child.name, c.pieces]));
};

describe("família de exemplo", () => {
  it("a conta sem família ganha a Família Souza, com histórico, fila e troca", async () => {
    const ana = await novaConta("Ana");
    await carregar(ana, "Ana");
    const { family, children } = await getFamilyOverview(ana.deps, { guardianId: ana.id });
    expect(family.name).toBe("Família Souza");
    expect(children.map((c) => [c.child.name, c.mode]).sort()).toEqual([["Lia", "atelie"], ["Theo", "laboratorio"]]);
    for (const c of children) expect(c.pieces).toBeGreaterThan(0);

    const ocorrencias = await servico`select date::text, status from public.task_completions where family_id = ${family.id}`;
    const datas = ocorrencias.map((o) => o.date as string).sort();
    expect(datas[0]! >= addDays(hoje(), -14)).toBe(true);
    expect(datas.at(-1)! < hoje()).toBe(true);
    expect(await ana.deps.occurrences.listAwaitingByFamily(family.id)).not.toHaveLength(0);
    const alertas = await ana.deps.alerts.list(family.id);
    expect(new Set(alertas.map((a) => a.kind))).toEqual(new Set(["aguardando", "troca"]));

    // O extrato fecha com as tarefas feitas e nunca fica negativo no caminho
    const [conta] = await servico`
      with l as (select *, sum(amount) over (partition by child_id order by created_at, id) as saldo from public.piece_ledger where family_id = ${family.id})
      select min(saldo)::int as menor,
             (sum(amount) filter (where kind = 'tarefa'))::int as tarefas,
             (select sum(pieces)::int from public.task_completions where family_id = ${family.id} and status = 'feita') as feitas from l`;
    expect(conta!.menor).toBeGreaterThan(0);
    expect(conta!.tarefas).toBe(conta!.feitas);
  });

  it("restaurar refaz só Lia e Theo, sem duplicar e sem tocar no resto da família", async () => {
    const bia = await novaFamilia("Bia");
    const lia = await novoPerfil(bia, "Lia");
    expect(await ids(bia)).toBeNull();
    await carregar(bia);
    const antes = await pecas(bia);
    const primeiros = (await ids(bia))!;
    expect(primeiros).toHaveLength(2);
    expect(primeiros).not.toContain(lia);

    // Uso: a recompensa muda de preço, a criança de verdade pede, e um dos perfis de exemplo sai
    const [filme] = await servico`select id from public.rewards where family_id = ${bia.familyId} and title like 'Escolher%'`;
    await bia.db.from("rewards").update({ cost: 99 }).eq("id", filme!.id);
    await servico`insert into public.redemptions (family_id, reward_id, child_id, cost) values (${bia.familyId}, ${filme!.id}, ${lia}, 99)`;
    await bia.db.rpc("delete_child", { child: primeiros[0]! });
    expect(await ids(bia)).toHaveLength(1);

    await Promise.all([carregar(bia), carregar(bia)]);
    const { children } = await getFamilyOverview(bia.deps, { guardianId: bia.id });
    expect(children).toHaveLength(3);
    expect(children.map((c) => c.child.id)).toContain(lia);
    expect(await ids(bia)).not.toEqual(expect.arrayContaining([primeiros[1]]));
    const recompensas = await bia.deps.rewards.listByFamily(bia.familyId);
    expect(recompensas).toHaveLength(3);
    expect(recompensas.find((r) => r.id === filme!.id)?.cost).toBe(10);
    const [pedido] = await servico`select count(*)::int as n from public.redemptions where child_id = ${lia}`;
    expect(pedido!.n).toBe(1);
    expect((await pecas(bia)).Theo).toBe(antes.Theo);
  });

  it("a criança e quem não entrou não carregam o exemplo, e outra família não vê nada dele", async () => {
    const caio = await novaFamilia("Caio");
    const filha = await novoPerfil(caio, "Nina");
    const outra = await novaFamilia("Duda");
    await carregar(caio);
    const nina = await entrarComo("Nina", filha);
    expect((await nina.db.rpc("load_example_family")).error).toMatchObject({ message: "so_responsavel" });
    expect((await nina.db.rpc("example_children")).error).toMatchObject({ message: "so_responsavel" });
    expect((await cliente().rpc("load_example_family")).error).not.toBeNull();
    expect(await ids(outra)).toBeNull();
    for (const tabela of ["children", "tasks", "task_completions", "rewards", "school_events", "alerts"]) {
      expect((await outra.db.from(tabela).select("id")).data, tabela).toEqual([]);
    }
  });
});
