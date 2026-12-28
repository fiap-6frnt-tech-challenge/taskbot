import { entrar, expect, semViolacoesGraves, test } from "./apoio";

test("o responsável entra e cria uma tarefa, e as telas principais passam no axe", async ({ page, responsavel }) => {
  await page.goto("/entrar");
  await semViolacoesGraves(page);
  await page.getByLabel("E-mail").fill(responsavel.email);
  await page.getByLabel("Senha").fill(responsavel.senha);
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL(/\/painel/);
  await expect(page.getByRole("heading", { level: 1, name: `Como está a semana de ${responsavel.crianca}` })).toBeVisible();
  await semViolacoesGraves(page);

  await page.goto("/tarefas");
  await page.getByRole("link", { name: "Nova tarefa" }).click();
  await page.getByLabel("Título").fill("Arrumar a mochila");
  await page.getByLabel("Ícone").selectOption({ label: "Mochila" });
  await page.getByLabel("Categoria").selectOption({ label: "Organização" });
  await page.getByLabel("Peças").fill("3");
  await page.getByRole("checkbox", { name: "Seg" }).check();
  await page.getByRole("button", { name: "Salvar" }).click();

  await expect(page.getByRole("status")).toHaveText("Tarefa salva.");
  await expect(page.getByRole("region", { name: "Tarefas da rotina" }).getByText("Arrumar a mochila")).toBeVisible();
  await semViolacoesGraves(page);

  await page.goto("/fila");
  await expect(page.getByRole("heading", { level: 1, name: "Nada para confirmar" })).toBeVisible();
  await semViolacoesGraves(page);

  await page.goto("/preferencias");
  await expect(page.getByRole("heading", { level: 1, name: /^Preferências de / })).toBeVisible();
  await semViolacoesGraves(page);
});

test("no celular, Nova tarefa rola até o formulário e o campo Título fica acima das abas", async ({ page, responsavel }) => {
  await page.setViewportSize({ width: 412, height: 823 });
  await entrar(page, responsavel);
  await page.goto("/tarefas");
  await page.getByRole("link", { name: "Nova tarefa" }).click();

  const editor = page.getByRole("region", { name: "Nova tarefa" });
  await expect(editor.getByRole("heading", { name: "Nova tarefa" })).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  const titulo = (await editor.getByLabel("Título").boundingBox())!;
  const abas = (await page.getByRole("navigation", { name: "Principal" }).boundingBox())!;
  expect(titulo.y).toBeGreaterThanOrEqual(0);
  expect(titulo.y + titulo.height).toBeLessThanOrEqual(abas.y);
});
