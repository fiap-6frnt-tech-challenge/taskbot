# S3-06 — Web: Alertas e "Quem fez o quê"

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/alertas-e-historico` |
| **Depende de** | S2-02 |
| **Desbloqueia** | S4-01 |

## Contexto

A visão geral tem as telas "Alertas" ("Só o que importa", resumo diário às 18h) e "Família → Quem fez o quê". O briefing pede central de alertas com resumo, pendências e pedidos de ajuda (p. 13) e histórico de ações por responsável (p. 26).

## Implementação

1. **Alertas:** pedidos de ajuda no topo, pendências (fila e trocas), agenda de amanhã; marcar como visto; atualização em tempo real e contador no menu.
2. **Resumo do dia:** cartão "Resumo das 18h" com `dailySummary` (o que foi feito, o que aguarda, pedidos de ajuda). Aparece no horário escolhido pela família (18h por padrão), no fuso dela.
3. **O que avisar:**
   - tipos de alerta: pedido de ajuda, tarefa para confirmar, pedido de troca, tarefa atrasada, resumo diário e agenda escolar;
   - para cada tipo, a família escolhe "na hora", "com som" ou "só no resumo";
   - o pedido de ajuda sempre chega.
4. **Quem fez o quê:** histórico paginado do `activity_log`, com quem fez (responsável ou criança), a ação e o horário. Entram aprovações, edições (com o antes e o depois), convites e trocas.

## Validação

- [ ] Fechar e abrir o navegador mantém os alertas
- [ ] O histórico mostra Ana e Caio separados nas aprovações do cenário "Confirmação"
