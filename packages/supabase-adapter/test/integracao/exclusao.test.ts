import { deleteChild, deleteFamily } from "@taskbot/domain";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cliente, convidar, limpar, novaFamilia, servico, SENHA, type Responsavel } from "./apoio";
import { familiaCompleta, retrato, TABELAS, type FamiliaCompleta } from "./familia";

let f: FamiliaCompleta;
let caio: Responsavel;
let bia: Responsavel;

beforeAll(async () => {
  [f, bia] = await Promise.all([familiaCompleta(), novaFamilia("Bia")]);
  caio = await convidar(f.ana, "Caio");
  // Um item de cada caminho do extrato e da troca, que o histórico e as chaves seguram
  await f.ana.deps.approvals.approve({ occurrenceId: f.lia.ocorrencia, guardianId: f.ana.id, autonomy: "sozinho" });
  await caio.deps.redemptionCommands.decide({ redemptionId: f.lia.pedido, guardianId: caio.id, approve: true });
});
afterAll(limpar);

const contas = async (...ids: string[]) => (await servico`select id from auth.users where id in ${servico(ids)}`).length;

async function linhasDaCrianca(id: string) {
  const comCrianca = TABELAS.filter((t) => !["families", "guardians", "guardian_invites", "rewards", "children"].includes(t));
  const contagens = await Promise.all(comCrianca.map(async (t) => [t, (await servico`select 1 from ${servico(t)} where child_id = ${id}`).length] as const));
  return Object.fromEntries(contagens);
}

describe("exclusão de dados", () => {
  it("excluir o perfil apaga tudo da Lia e a sessão dela, e não muda o Theo", async () => {
    expect(Object.values(await linhasDaCrianca(f.lia.id)).every((n) => n > 0)).toBe(true);
    const doTheo = await linhasDaCrianca(f.theo.id);

    await deleteChild(f.ana.deps, { guardianId: f.ana.id, childId: f.lia.id, confirmation: "Lia" });

    expect(Object.values(await linhasDaCrianca(f.lia.id)).every((n) => n === 0)).toBe(true);
    expect(await linhasDaCrianca(f.theo.id)).toEqual(doTheo);
    expect(await contas(f.lia.authId)).toBe(0);
    expect((await f.lia.db.from("tasks").select("id")).data ?? []).toEqual([]);
    const historico = await servico`select action, actor_guardian_id, child_id, entity_id, data::text from activity_log where family_id = ${f.ana.familyId} order by id desc`;
    expect(historico[0]).toEqual({ action: "excluir_perfil", actor_guardian_id: f.ana.id, child_id: null, entity_id: null, data: "{}" });
    expect(historico.filter((h) => h.data.includes("Lia") || h.data.includes(f.lia.id))).toEqual([]);
  });

  it("excluir a família apaga as linhas de todas as tabelas e as contas, e não toca na outra", async () => {
    const daBia = await retrato(bia.familyId);

    await deleteFamily(caio.deps, { guardianId: caio.id, confirmation: "Família de Ana" });

    const restou = Object.entries(await retrato(f.ana.familyId)).filter(([, valor]) => !valor.startsWith("0:"));
    expect(restou).toEqual([]);
    expect(await contas(f.ana.id, caio.id, f.theo.authId)).toBe(0);
    const { error } = await cliente().auth.signInWithPassword({ email: f.ana.email, password: SENHA });
    expect(error?.code).toBe("invalid_credentials");
    expect(await retrato(bia.familyId)).toEqual(daBia);
    expect(await contas(bia.id)).toBe(1);
  });
});
