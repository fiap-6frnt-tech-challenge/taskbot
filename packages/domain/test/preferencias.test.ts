import { describe, expect, it } from "vitest";
import { DEFAULT_GUARDIAN_PREFERENCES, DEFAULT_PREFERENCES, soundsEnabled, updateGuardianPreferences, updatePreferences } from "../src";
import { createInMemoryDeps, familiaSouza, lia, responsaveis, theo } from "../src/testing";

const [ana, caio] = responsaveis as [(typeof responsaveis)[number], (typeof responsaveis)[number]];
const bia = { id: "resp-bia", familyId: "fam-lima", name: "Bia", email: "bia@example.com" };
const setup = () =>
  createInMemoryDeps({
    families: [familiaSouza, { ...familiaSouza, id: "fam-lima", name: "Família Lima" }],
    children: [lia, theo],
    guardians: [...responsaveis, bia],
  });

describe("preferências da criança", () => {
  it("grava só o que mudou, e a outra criança não muda", async () => {
    const deps = setup();
    await updatePreferences(deps, { guardianId: ana.id, childId: lia.id, changes: { fontScale: 3, theme: "escuro" } });
    expect((await deps.children.findById(lia.id))?.preferences).toEqual({ ...lia.preferences, fontScale: 3, theme: "escuro" });
    expect((await deps.children.findById(theo.id))?.preferences).toEqual(theo.preferences);
  });

  it("com baixo estímulo não há som, e desligá-lo devolve os sons escolhidos (ADR-002)", async () => {
    const deps = setup();
    const quieta = await updatePreferences(deps, { guardianId: ana.id, childId: lia.id, changes: { lowStimulus: true, soundsEnabled: true } });
    expect(quieta.preferences).toMatchObject({ lowStimulus: true, soundsEnabled: true });
    expect(soundsEnabled(quieta.preferences)).toBe(false);
    const devolta = await updatePreferences(deps, { guardianId: ana.id, childId: lia.id, changes: { lowStimulus: false } });
    expect(soundsEnabled(devolta.preferences)).toBe(true);
  });

  it("recusa valor fora das opções, chave desconhecida e criança de outra família", async () => {
    const deps = setup();
    const errado = updatePreferences(deps, { guardianId: ana.id, childId: lia.id, changes: { fontScale: 5 as 1, soundVolume: 1.5, cor: "azul" } as never });
    await expect(errado).rejects.toMatchObject({ code: "dados_invalidos", details: { fields: { fontScale: expect.any(String), soundVolume: expect.any(String), cor: expect.any(String) } } });
    await expect(updatePreferences(deps, { guardianId: bia.id, childId: lia.id, changes: { fontScale: 2 } })).rejects.toMatchObject({ code: "fora_da_familia" });
    expect((await deps.children.findById(lia.id))?.preferences).toEqual(lia.preferences);
  });

  it("volta ao padrão com as preferências padrão", async () => {
    const deps = setup();
    await updatePreferences(deps, { guardianId: ana.id, childId: lia.id, changes: { contrast: "alto", complexity: "simples" } });
    const padrao = await updatePreferences(deps, { guardianId: caio.id, childId: lia.id, changes: DEFAULT_PREFERENCES });
    expect(padrao.preferences).toEqual(DEFAULT_PREFERENCES);
  });
});

describe("preferências dos responsáveis", () => {
  it("cada responsável muda só as próprias, a partir das padrão", async () => {
    const deps = setup();
    expect(await updateGuardianPreferences(deps, { guardianId: ana.id, changes: { fontFamily: "dislexia" } })).toEqual({ ...DEFAULT_GUARDIAN_PREFERENCES, fontFamily: "dislexia" });
    expect((await deps.guardians.findById(ana.id))?.preferences?.fontFamily).toBe("dislexia");
    expect((await deps.guardians.findById(caio.id))?.preferences).toBeUndefined();
  });

  it("recusa as preferências que são só da criança", async () => {
    const deps = setup();
    await expect(updateGuardianPreferences(deps, { guardianId: ana.id, changes: { complexity: "simples" } as never })).rejects.toMatchObject({
      code: "dados_invalidos",
      details: { fields: { complexity: expect.any(String) } },
    });
  });
});
