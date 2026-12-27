import { entrar, entregarParaACrianca, expect, nascimentoNoAtelie, PIN, semViolacoesGraves, test } from "./apoio";

test("jornada principal: a criança faz a tarefa, o responsável aprova e as peças e a evolução aparecem", async ({ page, familia }) => {
  await entrar(page, familia);

  await page.goto("/familia");
  const cadastro = page.getByRole("form", { name: "Cadastrar criança" });
  await cadastro.getByLabel("Nome ou apelido").fill("Lia");
  await cadastro.getByLabel("Data de nascimento").fill(nascimentoNoAtelie());
  await cadastro.getByLabel("Nome do robô").fill("Faísca");
  await cadastro.getByLabel("PIN de Lia").fill(PIN);
  await cadastro.getByRole("button", { name: "Cadastrar e criar acesso" }).click();
  await expect(page.getByText("Lia entrou na família. Agora é só entrar com o PIN.")).toBeVisible();

  await page.goto("/tarefas?nova=1");
  const editor = page.getByRole("region", { name: "Nova tarefa" });
  await editor.getByLabel("Título").fill("Arrumar a mochila");
  await editor.getByLabel("Ícone").selectOption({ label: "Mochila" });
  await editor.getByLabel("Categoria").selectOption({ label: "Organização" });
  await editor.getByLabel("Peças").fill("3");
  for (const dia of ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]) await editor.getByRole("checkbox", { name: dia, exact: true }).check();
  await editor.getByLabel("Responsável confirma").check();
  await editor.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status")).toHaveText("Tarefa salva.");

  await entregarParaACrianca(page, "Lia");
  await expect(page.getByRole("heading", { level: 1, name: "Oi, Lia! O que vamos montar hoje?" })).toBeVisible();
  await page.getByRole("button", { name: "Começar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Um passo de cada vez" })).toBeVisible();
  await page.getByRole("button", { name: "Começar" }).click();
  await page.getByRole("button", { name: "Terminei" }).click();
  await expect(page.getByText("Enviado!")).toBeVisible();
  await expect(page.getByRole("main")).toContainText("Aguardando confirmação");

  await entrar(page, familia);
  await page.goto("/fila");
  await expect(page.getByRole("heading", { level: 1, name: "1 para confirmar" })).toBeVisible();
  await semViolacoesGraves(page);
  await page.getByRole("radio", { name: "Fez sozinho" }).check();
  await page.getByRole("button", { name: "Aprovar", exact: true }).click();
  await expect(page.getByText("Aprovada: Arrumar a mochila · Lia.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Nada para confirmar" })).toBeVisible();

  await page.goto("/painel");
  await expect(page.getByRole("row", { name: /\(hoje\)/ })).toContainText("1 de 1 feita");
  const pecas = page.getByRole("region", { name: "Peças por autonomia" });
  await expect(pecas.getByRole("listitem").filter({ hasText: "Organização" })).toContainText("1 de 1 vez por conta própria");

  await page.goto("/trocas");
  const extrato = page.getByRole("region", { name: "Extrato de Lia" });
  await expect(extrato).toContainText("Saldo 3 peças");
  const lancamentos = extrato.getByRole("listitem");
  await expect(lancamentos).toHaveCount(1);
  await expect(lancamentos).toContainText(["Arrumar a mochila"]);
  await expect(lancamentos.first()).toContainText("confirmada por Ana");
  await expect(lancamentos.first()).toContainText("+3");

  const { data: ocorrencias } = await familia.db.from("task_completions").select("status, autonomy, xp");
  expect(ocorrencias).toEqual([{ status: "feita", autonomy: "sozinho", xp: 25 }]);
});
