# S4-06 — Correções da auditoria

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 2 (web) + Dev 3 (app) |
| **Duração** | 1 dia cada |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/correcoes` · `dev3-app/correcoes` |
| **Depende de** | S4-02 |
| **Desbloqueia** | S4-07, S4-08 |

## Contexto

A auditoria (S4-02) gera uma lista priorizada de problemas de acessibilidade, UX e bugs encontrados no smoke.

## Implementação

1. Corrigir na ordem: bloqueia uma jornada → viola WCAG AA → incomoda.
2. Cada correção com teste ou história que evite a regressão.
3. O que não der tempo vira "limitação conhecida" no `docs/design-e-acessibilidade.md`, com o motivo.

## Validação

- [ ] Nenhum problema que bloqueie jornada aberto em 07/01
- [ ] axe e Lighthouse repetidos depois das correções, com os números registrados
