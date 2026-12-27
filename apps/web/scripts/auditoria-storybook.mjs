// Auditoria das histórias isoladas após `pnpm --filter @taskbot/storybook build`.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const raiz = resolve(fileURLToPath(new URL("../../storybook/storybook-static/", import.meta.url)));
const tipos = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const servidor = createServer(async (req, res) => {
  try {
    const arquivo = resolve(raiz, `.${decodeURIComponent(new URL(req.url, "http://localhost").pathname)}`);
    if (!arquivo.startsWith(raiz + sep)) throw new Error("Caminho inválido");
    const dados = await readFile(arquivo);
    res.writeHead(200, { "Content-Type": tipos[extname(arquivo)] ?? "application/octet-stream" });
    res.end(dados);
  } catch {
    res.writeHead(404).end();
  }
});

const variacoes = [
  ["pais-claro", "modo:pais;tema:claro;contraste:padrao"],
  ["atelie-claro", "modo:atelie;tema:claro;contraste:padrao"],
  ["laboratorio-claro", "modo:laboratorio;tema:claro;contraste:padrao"],
  ["escuro-alto", "modo:pais;tema:escuro;contraste:alto"],
];
let navegador;
try {
  const indice = JSON.parse(await readFile(resolve(raiz, "index.json"), "utf8"));
  const todasHistorias = Object.values(indice.entries).filter((entrada) => entrada.type === "story");
  const repeticao = process.env.AUDITORIA_REPETIR ? JSON.parse(await readFile(process.env.AUDITORIA_REPETIR, "utf8")) : null;
  const selecionadas = repeticao ? todasHistorias.filter((h) => repeticao.falhas.some((f) => f.historia === h.id)) : todasHistorias;
  const historias = process.env.AUDITORIA_LIMITE ? selecionadas.slice(0, Number(process.env.AUDITORIA_LIMITE)) : selecionadas;
  if (!historias.length) throw new Error("Nenhuma história encontrada no build do Storybook");
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${servidor.address().port}`;
  navegador = await chromium.launch({ headless: true, ...(process.env.AUDITORIA_CHROMIUM ? { executablePath: process.env.AUDITORIA_CHROMIUM } : {}) });
  const contexto = await navegador.newContext();
  const pagina = await contexto.newPage();
  const falhas = [];
  let verificadas = 0;
  for (const historia of historias) {
    for (const [variacao, globals] of variacoes) {
      try {
        await pagina.goto(`${url}/iframe.html?id=${encodeURIComponent(historia.id)}&viewMode=story&globals=${encodeURIComponent(globals)}`, { waitUntil: "load" });
        await pagina.locator("#storybook-root:not([hidden])").waitFor({ timeout: 15000 });
        await pagina.waitForFunction(() => document.querySelector("#storybook-root")?.childElementCount > 0, null, { timeout: 15000 });
        await pagina.evaluate(() => document.fonts.ready);
        // Não medir contraste no meio da animação de entrada dos carimbos.
        await pagina.waitForTimeout(800);
        // O addon a11y também pode estar executando axe na abertura da história.
        let resultado;
        for (let tentativa = 0; tentativa < 4; tentativa++) {
          try {
            resultado = await new AxeBuilder({ page: pagina }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
            break;
          } catch (erro) {
            if (!String(erro).includes("Axe is already running") || tentativa === 3) throw erro;
            await pagina.waitForTimeout(1000);
          }
        }
        const graves = resultado.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        if (graves.length) falhas.push({ historia: historia.id, variacao, violacoes: graves.map((v) => ({ id: v.id, impacto: v.impact, alvos: v.nodes.map((n) => n.target) })) });
        verificadas++;
      } catch (erro) {
        console.error(`${historia.id} / ${variacao}: ${String(erro)}`);
        falhas.push({ historia: historia.id, variacao, erro: String(erro) });
      }
    }
    if (verificadas && verificadas % 40 === 0) console.log(`${verificadas}/${historias.length * variacoes.length} verificações concluídas`);
  }
  const relatorio = JSON.stringify({ data: new Date().toISOString(), historias: historias.length, variacoes: variacoes.map(([nome]) => nome), verificadas, falhas }, null, 2);
  if (process.env.AUDITORIA_ARQUIVO) await writeFile(process.env.AUDITORIA_ARQUIVO, `${relatorio}\n`);
  console.log(relatorio);
  if (falhas.length) process.exitCode = 1;
} finally {
  await navegador?.close();
  servidor.close();
}
