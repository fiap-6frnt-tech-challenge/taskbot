// Regra de dependência do TaskBot (S0-07). A CI confere com `pnpm deps:check`.
// Os caminhos são relativos à raiz do monorepo. Cada app roda à parte com o próprio
// tsconfig.depcruise.json, porque o alias "@/*" aponta para o src de cada um
// (veja scripts/dependencias.mjs).

/** UI, frameworks e IO que o domínio não pode importar (resolvidos em node_modules ou não instalados). */
const FRAMEWORKS =
  "(^|node_modules/)(react|react-dom|react-native[^/]*|@react-native[^/]*|next|expo[^/]*|@expo|@supabase)(/|$)";

/** A porta de entrada de cada módulo. */
const MODULE_INDEX = "^apps/[^/]+/src/modules/[^/]+/index\\.tsx?$";

/** @type {import("dependency-cruiser").IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "dominio-puro",
      comment: "@taskbot/domain não importa apps, adaptadores, componentes de UI, React, Next, Expo nem Supabase.",
      severity: "error",
      from: { path: "^packages/domain/" },
      to: { path: ["^apps/", "^packages/(supabase-adapter|ui|ui-native)/", FRAMEWORKS] },
    },
    {
      name: "ui-sem-app-nem-adaptador",
      comment: "@taskbot/ui e @taskbot/ui-native não importam apps nem adaptadores.",
      severity: "error",
      from: { path: "^packages/(ui|ui-native)/" },
      to: { path: ["^apps/", "^packages/supabase-adapter/", "(^|node_modules/)@supabase(/|$)"] },
    },
    {
      name: "adaptador-so-na-infra",
      comment: "Os apps só usam @taskbot/supabase-adapter dentro de src/infra, onde fica a composição.",
      severity: "error",
      from: { path: "^apps/", pathNot: "^apps/[^/]+/src/infra/" },
      to: { path: "^packages/supabase-adapter/" },
    },
    {
      name: "modulo-so-pelo-index",
      comment: "Um módulo não importa o interior de outro, só o index.ts dele.",
      severity: "error",
      from: { path: "^apps/([^/]+)/src/modules/([^/]+)/" },
      to: { path: "^apps/$1/src/modules/", pathNot: ["^apps/$1/src/modules/$2/", MODULE_INDEX] },
    },
    {
      name: "rota-so-pelo-index",
      comment: "Rotas, shared e infra usam um módulo só pelo index.ts dele.",
      severity: "error",
      from: { path: "^apps/([^/]+)/src/", pathNot: "^apps/[^/]+/src/modules/" },
      to: { path: "^apps/$1/src/modules/", pathNot: MODULE_INDEX },
    },
    {
      name: "shared-sem-modulo",
      comment: "src/shared guarda o que é comum, então não importa módulos nem rotas.",
      severity: "error",
      from: { path: "^apps/([^/]+)/src/shared/" },
      to: { path: "^apps/$1/src/(modules|app)/" },
    },
    {
      name: "sem-ciclo",
      comment: "Sem dependência circular.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "import-resolvido",
      comment: "Todo import precisa ser resolvido; sem isso, as regras acima não enxergam a dependência.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    // Pacotes npm entram no grafo (para a regra do domínio), mas não são analisados por dentro
    doNotFollow: { path: "node_modules" },
    // Só saídas de build dos workspaces. Um padrão solto como "dist/" também tiraria do grafo
    // pacotes npm como node_modules/@supabase/supabase-js/dist, e a regra do domínio não os veria.
    exclude: { path: "^(apps|packages)/[^/]+/(\\.next|\\.expo|\\.turbo|dist|storybook-static)/" },
    // Conta também `import type`: o domínio não pode depender nem dos tipos de um framework
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      mainFields: ["module", "main", "types", "typings"],
    },
  },
};
