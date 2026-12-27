import { entrar, entregarParaACrianca, expect, hojeNaFamilia, sessaoDaCrianca, test, type ResponsavelDeTeste } from "./apoio";

async function tarefaFeitaPelaCrianca(responsavel: ResponsavelDeTeste, confirmacao: "automatica" | "responsavel") {
  const id = crypto.randomUUID();
  const { error } = await responsavel.db.from("tasks").insert({
    id,
    series_id: id,
    family_id: responsavel.familyId,
    child_id: responsavel.criancaId,
    title: "Arrumar a mochila",
    icon: "mochila",
    skill: "organizacao",
    recurrence: { kind: "diaria" },
    period: "manha",
    confirmation: confirmacao,
    pieces: 3,
  });
  if (error) throw error;
  const crianca = await sessaoDaCrianca(responsavel.criancaId);
  const dia = hojeNaFamilia();
  for (const rpc of ["start_task", "submit_task"]) {
    const r = await crianca.rpc(rpc, { task: id, day: dia });
    if (r.error) throw r.error;
  }
  return crianca;
}

test("aprovar de novo numa aba desatualizada não credita duas vezes", async ({ page, responsavel }) => {
  await tarefaFeitaPelaCrianca(responsavel, "responsavel");
  await entrar(page, responsavel);

  const abaAntiga = await page.context().newPage();
  await abaAntiga.routeWebSocket(/\/realtime\//, () => {});
  await abaAntiga.goto("/fila");
  await expect(abaAntiga.getByRole("heading", { level: 1, name: "1 para confirmar" })).toBeVisible();

  await page.goto("/fila");
  await page.getByRole("button", { name: "Aprovar", exact: true }).click();
  await expect(page.getByText("Aprovada: Arrumar a mochila · Lia.")).toBeVisible();

  await expect(abaAntiga.getByRole("heading", { level: 1, name: "1 para confirmar" })).toBeVisible();
  await abaAntiga.getByRole("button", { name: "Aprovar", exact: true }).click();
  await expect(abaAntiga.getByText("Aprovada: Arrumar a mochila · Lia.")).toBeVisible();
  await expect(abaAntiga.getByRole("region", { name: "Aprovadas hoje" }).getByRole("listitem")).toHaveCount(1);

  await page.goto("/trocas");
  const extrato = page.getByRole("region", { name: "Extrato de Lia" });
  await expect(extrato).toContainText("Saldo 3 peças");
  await expect(extrato.getByRole("listitem")).toHaveCount(1);
});

test("pedir troca sem peças suficientes não debita nada", async ({ page, responsavel }) => {
  const crianca = await tarefaFeitaPelaCrianca(responsavel, "automatica");
  const experiencia = await responsavel.db
    .from("rewards")
    .insert({ family_id: responsavel.familyId, title: "Passeio no parque", icon: "planta", cost: 50 })
    .select("id")
    .single();
  if (experiencia.error) throw experiencia.error;

  const pedido = await crianca.rpc("request_redemption", { reward: experiencia.data.id });
  expect(pedido.error?.message).toBe("saldo_insuficiente");

  await entrar(page, responsavel);
  await page.goto("/trocas");
  await expect(page.getByRole("heading", { name: "Nenhum pedido de Lia" })).toBeVisible();
  await expect(page.getByText("Lia tem 3 peças.")).toBeVisible();
  const extrato = page.getByRole("region", { name: "Extrato de Lia" });
  await expect(extrato).toContainText("Saldo 3 peças");
  await expect(extrato.getByRole("listitem")).toHaveCount(1);
  await expect(extrato.getByRole("listitem")).toContainText("+3");
});

test("a criança não entra na área dos pais", async ({ page, responsavel }) => {
  await entrar(page, responsavel);
  await entregarParaACrianca(page, "Lia");

  for (const rota of ["/painel", "/fila", "/tarefas", "/agenda", "/familia", "/familia/historico", "/trocas", "/recompensas", "/preferencias", "/alertas"]) {
    await page.goto(rota);
    await expect(page).toHaveURL(new RegExp(`/entrar\\?voltar=${encodeURIComponent(rota)}$`));
  }

  await page.goto("/meu-dia");
  await expect(page.getByRole("heading", { level: 1, name: "Oi, Lia! O que vamos montar hoje?" })).toBeVisible();
});

test("tarefa aberta vira não realizada quando o dia acaba, e a criança não vê", async ({ page, responsavel, relogio }) => {
  await relogio("2026-12-02T23:50:00-03:00");
  await entrar(page, responsavel);

  await page.goto("/tarefas?nova=1");
  const editor = page.getByRole("region", { name: "Nova tarefa" });
  await editor.getByLabel("Título").fill("Arrumar a cama");
  await editor.getByLabel("Ícone").selectOption({ label: "Cama" });
  await editor.getByLabel("Categoria").selectOption({ label: "Autocuidado" });
  await editor.getByLabel("Peças").fill("2");
  await editor.getByRole("checkbox", { name: "Qua", exact: true }).check();
  await editor.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status")).toHaveText("Tarefa salva.");

  await page.goto("/painel");
  await expect(page.getByRole("row", { name: "Quarta, 2 de dezembro (hoje)" })).toContainText("0 de 1 feita, 1 pendente");

  await relogio("2026-12-03T00:10:00-03:00");
  await page.reload();
  await expect(page.getByRole("row", { name: "Quarta, 2 de dezembro" })).toContainText("0 de 1 feita, 1 não realizada");
  await expect(page.getByRole("row", { name: "Quinta, 3 de dezembro (hoje)" })).toContainText("Sem tarefas");

  await entregarParaACrianca(page, "Lia");
  await expect(page.getByRole("heading", { name: "Dia livre!" })).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText("Arrumar a cama");
  await expect(page.getByRole("main")).not.toContainText("realizada");
});
