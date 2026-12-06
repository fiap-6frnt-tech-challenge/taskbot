// Regra de dependência (S0-07) com o dependency-cruiser. As regras ficam em .dependency-cruiser.cjs.
//
//   pnpm deps:check   confere as regras nos pacotes e nos dois apps (roda na CI)
//   pnpm deps:grafo   gera docs/dependencias.md com os diagramas em Mermaid
//
// Cada app roda à parte com o próprio tsconfig.depcruise.json: o alias "@/*" aponta para o src
// de cada app, e o dependency-cruiser lê um tsconfig por vez.

import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const depcruise = path.join(root, "node_modules/dependency-cruiser/bin/dependency-cruise.mjs");

const targets = [
  { name: "Pacotes", source: "packages" },
  { name: "Web", source: "apps/web/src", tsConfig: "apps/web/tsconfig.depcruise.json" },
  { name: "Mobile", source: "apps/mobile/src", tsConfig: "apps/mobile/tsconfig.depcruise.json" },
];

// No grafo, um nó por pacote, por módulo e por pasta de src (app, infra, shared...).
// Bibliotecas npm, tipos globais (.d.ts), estilos, imagens e fontes ficam de fora.
const COLLAPSE = "^(packages/[^/]+|apps/[^/]+/src/modules/[^/]+|apps/[^/]+/src/[^/]+)";
const GRAPH_EXCLUDE = "node_modules|\\.d\\.ts$|\\.(css|png|jpe?g|svg|otf|ttf)$";
const GRAPH_FILE = "docs/dependencias.md";

function cruise(target, extraArgs, stdio) {
  const args = [depcruise, target.source, "--config", ".dependency-cruiser.cjs", ...extraArgs];
  // Caminho absoluto: com um relativo, o dependency-cruiser repete a pasta do tsconfig no caminho
  if (target.tsConfig) args.push("--ts-config", path.join(root, target.tsConfig));
  const result = spawnSync(process.execPath, args, { cwd: root, stdio, encoding: "utf8" });
  if (result.error) throw result.error;
  return result;
}

function check() {
  let failed = false;
  for (const target of targets) {
    console.log(`\n${target.name} (${target.source})`);
    if (cruise(target, [], "inherit").status !== 0) failed = true;
  }
  process.exitCode = failed ? 1 : 0;
}

function graph() {
  const sections = targets
    .filter((target) => target.tsConfig)
    .map((target) => {
      const result = cruise(
        target,
        ["--output-type", "mermaid", "--collapse", COLLAPSE, "--exclude", GRAPH_EXCLUDE],
        ["ignore", "pipe", "inherit"],
      );
      if (result.status !== 0) process.exit(result.status ?? 1);
      return `## ${target.name}\n\n\`\`\`mermaid\n${result.stdout.trim()}\n\`\`\`\n`;
    });

  const header = [
    "# Dependências entre pacotes e módulos",
    "",
    "Gerado por `pnpm deps:grafo` a partir dos imports. Não edite à mão: rode o script de novo depois de mudar a estrutura.",
    "",
    "Cada seta vai de quem importa para quem é importado. As regras que a CI confere ficam em [`.dependency-cruiser.cjs`](../.dependency-cruiser.cjs).",
    "",
  ].join("\n");
  writeFileSync(path.join(root, GRAPH_FILE), `${header}\n${sections.join("\n")}`);
  console.log(`${GRAPH_FILE} atualizado`);
}

const commands = { check, grafo: graph };
const command = commands[process.argv[2] ?? ""];
if (!command) {
  console.error("Uso: node scripts/dependencias.mjs <check|grafo>");
  process.exit(1);
}
command();
