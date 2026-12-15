# S2-13 — E2E: esqueleto na CI

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 0.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/e2e-esqueleto` |
| **Depende de** | S1-07, S2-01 |
| **Desbloqueia** | S4-01 |

## Contexto

O E2E da jornada principal é obrigatório (briefing p. 29) e vale 2 pontos. Se ele só nascer no Sprint 4, um problema de ambiente (Supabase local na CI, build da web ou dados de teste) aparece a poucos dias da entrega. Por isso o esqueleto entra agora e cresce até o S4-01.

## Implementação

1. Pasta `apps/web/e2e` com Playwright e `@axe-core/playwright`.
2. Job `e2e` na CI, com o mesmo Supabase local do job de integração (S2-01): migrações, build da web contra o banco local e um responsável de teste criado no setup.
3. Primeiro teste: o responsável entra e vê o painel. Quando o S2-07 estiver mergeado, o teste também cria uma tarefa.
4. Relatório HTML do Playwright como artefato da CI.

## Validação

- [x] Job `e2e` verde em todo PR, em menos de 5 minutos
- [x] Quebrar a tela de entrar de propósito faz o job falhar

## Cuidados

- **Rodar na máquina:** `pnpm dlx supabase start`, uma vez `pnpm --filter @taskbot/web exec playwright install chromium`, depois `pnpm test:e2e`. O Playwright faz o build da web com as variáveis do Supabase local e sobe em `localhost:3100`. Ele recusa qualquer Supabase que não seja local.
- **Arquivos `*.e2e.ts`:** com `*.spec.ts`, o Vitest da web também tentaria rodá-los.
- **Dados de teste:** cada teste cria a própria família (responsável Ana e criança Lia) pela API, com e-mail aleatório em `@e2e.test`. Nada é apagado no fim: o banco da CI é descartado, e o local pode ser limpo com `supabase db reset`.
- **Acessibilidade:** `semViolacoesGraves` roda o axe (WCAG 2.2 A e AA) e falha com violação séria ou crítica. Hoje passa em entrar, painel e tarefas.
- **Na CI:** uma nova tentativa em caso de falha, com trace e print, e o relatório HTML no artefato `relatorio-e2e`.
- **Quebra de propósito:** trocar o texto do botão "Entrar" fez o teste falhar na máquina e na CI (numa branch temporária, já apagada). Só o job `e2e` ficou vermelho.
- **Tempo na CI:** de 2 a 4 minutos. Quem manda é a subida do Supabase local, que variou de 36 s a 177 s. O teste em si leva uns 20 s, com o build da web.
