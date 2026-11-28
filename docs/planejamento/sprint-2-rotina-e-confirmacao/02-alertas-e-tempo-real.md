# S2-02 — Alertas persistidos e tempo real

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/alertas` |
| **Depende de** | S1-02 |
| **Desbloqueia** | S2-04, S2-06, S3-06 |

## Contexto

O briefing exige uma central de alertas com resumo, pendências e pedidos de ajuda, consultável depois de fechar o app (p. 13). O notificador atual só fazia broadcast num canal público.

## Implementação

1. As RPCs gravam em `alerts`: pedido de ajuda, tarefa aguardando, pedido de troca, evento escolar de amanhã.
2. Realtime por `postgres_changes` na tabela `alerts` (respeita a RLS); remover o canal público.
3. Casos de uso: `listAlerts`, `markAlertRead`, `dailySummary(familyId, date)` (feito, aguardando, ajuda, trocas e agenda do dia seguinte, para o resumo das 18h).
4. Preferências de alerta por família (o que avisar), usadas pelo resumo e pela lista.
5. Cliente de tempo real reutilizável (web e app): assina os alertas da família e invalida as consultas.

## Validação

- [ ] Pedido de ajuda no app aparece na web em menos de 2 s, sem recarregar
- [ ] Fechar e abrir a web: o alerta continua lá (persistido)
- [ ] Responsável da família B não recebe evento da família A
