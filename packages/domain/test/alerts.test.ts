import { describe, expect, it } from "vitest";
import { dailySummary, getAlertSettings, listAlerts, markAlertRead, saveAlertSettings, type Alert, type AlertSettings } from "../src";
import { createInMemoryDeps } from "../src/testing/in-memory";
import { familiaSouza, lia, theo } from "../src/testing/fixtures";

const now = new Date("2026-12-07T01:30:00Z"); // Ainda é dia 6 em São Paulo.
const alerts: Alert[] = [
  { id: "help", familyId: familiaSouza.id, childId: lia.id, kind: "ajuda", refId: "one", data: {}, createdAt: now },
  { id: "exchange", familyId: familiaSouza.id, childId: lia.id, kind: "troca", refId: "two", data: {}, createdAt: now },
  { id: "other", familyId: "other-family", kind: "ajuda", refId: "three", data: {}, createdAt: now },
];

function setup() {
  return createInMemoryDeps({
    now, alerts, families: [familiaSouza], children: [lia, theo],
    schoolEvents: [
      { id: "tomorrow", familyId: familiaSouza.id, childId: lia.id, kind: "prova", title: "Prova", date: "2026-12-07" },
      { id: "later", familyId: familiaSouza.id, childId: theo.id, kind: "evento", title: "Feira", date: "2026-12-08" },
    ],
  });
}

describe("alertas", () => {
  it("aplica preferências à lista e mantém ajuda imediata", async () => {
    const deps = setup();
    const settings = await getAlertSettings(deps, familiaSouza.id);
    expect(settings.summaryTime).toBe("18:00");
    await saveAlertSettings(deps, familiaSouza.id, { ...settings, modes: { ...settings.modes, troca: "so_resumo" } });
    expect((await listAlerts(deps, familiaSouza.id)).map(a => a.id)).toEqual(["help"]);
    await expect(saveAlertSettings(deps, familiaSouza.id, { ...settings, modes: { ...settings.modes, ajuda: "so_resumo" } })).rejects.toMatchObject({ code: "dados_invalidos" });
  });

  it("marca uma única vez e não altera alerta de outra família", async () => {
    const deps = setup();
    await markAlertRead(deps, familiaSouza.id, "other");
    expect((await deps.alerts.list("other-family"))[0]?.readAt).toBeUndefined();
    await markAlertRead(deps, familiaSouza.id, "help");
    deps.setNow(new Date("2026-12-08T00:00:00Z"));
    await markAlertRead(deps, familiaSouza.id, "help");
    expect((await deps.alerts.list(familiaSouza.id)).find(a => a.id === "help")?.readAt).toEqual(now);
  });

  it("calcula o resumo no fuso da família e inclui apenas agenda de amanhã", async () => {
    const deps = setup();
    const summary = await dailySummary(deps, familiaSouza.id, "2026-12-06");
    expect(summary.help).toBe(1);
    expect(summary.tomorrowEvents.map(e => e.id)).toEqual(["tomorrow"]);
    expect(summary.settings.summaryTime).toBe("18:00");
  });

  it("conta feitos do dia e pendências atuais da família", async () => {
    const occurrence = { taskId: "tarefa", childId: lia.id, date: "2026-12-06", stepIndex: 0, elapsedSeconds: 0, xp: 0, approvalSeq: 0, title: "Tarefa", skill: "casa" as const, pieces: 1, helpRequested: false };
    const deps = createInMemoryDeps({
      families: [familiaSouza], children: [lia], now,
      occurrences: [
        { ...occurrence, id: "feito", status: "feita", approvedAt: now },
        { ...occurrence, id: "feito-outro-dia", status: "feita", approvedAt: new Date("2026-12-07T04:00:00Z") },
        { ...occurrence, id: "aguarda", status: "aguardando" },
      ],
      redemptions: [{ id: "troca", childId: lia.id, rewardId: "premio", cost: 3, status: "aguardando", requestedAt: now }],
    });
    expect(await dailySummary(deps, familiaSouza.id, "2026-12-06")).toMatchObject({ completed: 1, awaiting: 1, redemptions: 1 });
  });

  it("rejeita horário inválido", async () => {
    const deps = setup();
    const settings: AlertSettings = await getAlertSettings(deps, familiaSouza.id);
    await expect(saveAlertSettings(deps, familiaSouza.id, { ...settings, summaryTime: "25:00" })).rejects.toMatchObject({ code: "dados_invalidos" });
  });
});
