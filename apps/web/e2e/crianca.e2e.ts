import { expect, semViolacoesGraves, tabAte, test } from "./apoio";

// Fluxo da criança só pelo teclado: o responsável entrega o aparelho, a criança entra com o PIN e faz uma tarefa com etapas
test("a criança entra com o PIN e faz uma tarefa com etapas pelo teclado", async ({ page, responsavel }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(responsavel.email);
  await page.getByLabel("Senha").fill(responsavel.senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/painel/);

  // Tarefa de todo dia, com duas etapas e aprovação automática
  await page.goto("/tarefas?nova=1");
  const editor = page.getByRole("region", { name: "Nova tarefa" });
  await editor.getByLabel("Título").fill("Arrumar a cama");
  await editor.getByLabel("Ícone").selectOption({ label: "Cama" });
  await editor.getByLabel("Categoria").selectOption({ label: "Autocuidado" });
  await editor.getByLabel("Peças").fill("2");
  for (const dia of ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]) await editor.getByRole("checkbox", { name: dia, exact: true }).check();
  await editor.getByLabel("Automática").check();
  await editor.getByLabel("Etapas (uma por linha)").fill("Esticar o lençol\nArrumar o travesseiro");
  await editor.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status")).toHaveText("Tarefa salva.");

  await page.goto("/painel");
  const entregar = page.getByRole("button", { name: "Entregar para a criança" }).first();
  await tabAte(page, entregar);
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { level: 1, name: "Quem vai usar o TaskBot agora?" })).toBeVisible();
  await semViolacoesGraves(page);
  await tabAte(page, page.getByRole("link", { name: /Lia/ }));
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { level: 1, name: "Oi, Lia! Digite seu PIN" })).toBeVisible();
  await semViolacoesGraves(page);
  // PIN errado: avisa e limpa o campo
  await page.keyboard.type("1111");
  await expect(page.getByText("Esse PIN não confere. Vamos tentar de novo?")).toBeVisible();
  await expect(page.getByLabel("Seu PIN")).toHaveValue("");
  await page.keyboard.type(responsavel.pin);

  await expect(page.getByRole("heading", { level: 1, name: "Oi, Lia! O que vamos montar hoje?" })).toBeVisible();
  await semViolacoesGraves(page);
  await tabAte(page, page.getByRole("button", { name: "Começar" }));
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { level: 1, name: "Um passo de cada vez" })).toBeVisible();
  await semViolacoesGraves(page);
  await tabAte(page, page.getByRole("button", { name: "Começar" }));
  await page.keyboard.press("Enter");
  const passo = page.getByRole("button", { name: "Fiz este passo" });
  await tabAte(page, passo);
  await page.keyboard.press("Enter");
  const terminei = page.getByRole("button", { name: "Terminei" });
  await tabAte(page, terminei);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Todos os passos feitos")).toBeVisible();

  // Pedir ajuda também vai pelo teclado
  await tabAte(page, page.getByRole("button", { name: "Pedir ajuda" }));
  await page.keyboard.press("Enter");
  await expect(page.getByText("Pedido de ajuda enviado.")).toBeVisible();

  // Trocar de perfil desfaz o vínculo: a área da criança volta a pedir o perfil
  await page.getByRole("button", { name: "Trocar perfil" }).first().click();
  await expect(page).toHaveURL(/\/quem-vai-usar/);
  await page.goto("/meu-dia");
  await expect(page).toHaveURL(/\/quem-vai-usar/);
});
