import { describe, expect, it } from "vitest";
import { createReward, deleteChild, deleteFamily, setChildPin } from "../src";
import { createInMemoryDeps, familiaSouza, lancamentosDemo, lia, responsaveis, theo } from "../src/testing";

const guardianId = responsaveis[0]!.id;
const bia = { id: "resp-bia", familyId: "fam-lima", name: "Bia", email: "bia@example.com" };
const familiaLima = { ...familiaSouza, id: "fam-lima", name: "Família Lima" };
const setup = () =>
  createInMemoryDeps({ families: [familiaSouza, familiaLima], children: [lia, theo], guardians: [...responsaveis, bia], ledger: lancamentosDemo });

describe("excluir o perfil da criança", () => {
  it("apaga o que é dela, mantém o irmão e deixa no histórico só que houve a exclusão", async () => {
    const deps = setup();
    await setChildPin(deps, { guardianId, childId: lia.id, pin: "1234" });
    await deps.childSession.signIn(lia.id, "1234");
    const doTheo = await deps.ledger.listByChild(theo.id);

    await deleteChild(deps, { guardianId, childId: lia.id, confirmation: ` ${lia.name.toUpperCase()} ` });

    expect(await deps.children.findById(lia.id)).toBeNull();
    expect(await deps.ledger.listByChild(lia.id)).toEqual([]);
    expect(await deps.childSession.currentChildId()).toBeNull();
    expect(await deps.ledger.listByChild(theo.id)).toEqual(doTheo);
    const historico = await deps.history.list(familiaSouza.id);
    expect(historico).toHaveLength(1);
    expect(historico[0]).toMatchObject({ action: "excluir_perfil", entity: "children", guardianId, data: {} });
    expect(JSON.stringify(historico)).not.toContain(lia.id);
  });

  it("recusa o nome errado e a criança de outra família", async () => {
    const deps = setup();
    await expect(deleteChild(deps, { guardianId, childId: lia.id, confirmation: "Theo" })).rejects.toMatchObject({ code: "dados_invalidos" });
    await expect(deleteChild(deps, { guardianId: bia.id, childId: lia.id, confirmation: lia.name })).rejects.toMatchObject({ code: "fora_da_familia" });
    expect(await deps.children.findById(lia.id)).not.toBeNull();
  });
});

describe("excluir a família", () => {
  it("apaga crianças, responsáveis e recompensas, e não toca na outra família", async () => {
    const deps = setup();
    await createReward(deps, { guardianId, title: "Filme", icon: "ingresso", cost: 1, familySeal: false });
    await expect(deleteFamily(deps, { guardianId, confirmation: "Souza" })).rejects.toMatchObject({ code: "dados_invalidos" });

    await deleteFamily(deps, { guardianId, confirmation: familiaSouza.name });

    expect(await deps.families.findById(familiaSouza.id)).toBeNull();
    expect(await deps.children.listByFamily(familiaSouza.id)).toEqual([]);
    expect(await deps.guardians.listByFamily(familiaSouza.id)).toEqual([]);
    expect(await deps.rewards.listByFamily(familiaSouza.id)).toEqual([]);
    expect(await deps.history.list(familiaSouza.id)).toEqual([]);
    expect(await deps.guardians.findById(bia.id)).toEqual(bia);
  });
});
