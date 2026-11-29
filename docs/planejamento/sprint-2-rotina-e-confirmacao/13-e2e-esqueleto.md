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

- [ ] Job `e2e` verde em todo PR, em menos de 5 minutos
- [ ] Quebrar a tela de entrar de propósito faz o job falhar
