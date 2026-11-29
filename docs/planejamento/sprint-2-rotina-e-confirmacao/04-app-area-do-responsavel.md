# S2-04 — App: alertas e fila do responsável

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/app-pais` |
| **Depende de** | S2-02, S2-03 |
| **Desbloqueia** | S4-01 |

## Contexto

O briefing pede no mobile a consulta de alertas e pedidos de ajuda e a confirmação de tarefas pelo responsável (p. 6). O Figma tem Painel, Fila e Alertas no formato App (390 px). As outras telas dos pais também existem nesse formato, mas no app ficam P2 ([inventário](../../telas.md#responsáveis)).

## Implementação

1. **Alertas:** lista com pedido de ajuda em destaque, resumo do dia e "marcar como visto"; atualização em tempo real.
2. **Fila:** componente "Aprovação (mobile)" com a autonomia (Fez sozinho, Com lembrete, Com ajuda), Aprovar, Revisar juntos e "Aprovar todas" (lote), além de "Aprovadas hoje" com quem aprovou. A autonomia já vem marcada, como no S2-06, para aprovar com 1 toque.
3. **Painel:** versão compacta do painel da semana (reaproveita o caso de uso da web).
4. Feedback: carimbo "Aprovado", desfazer por 10 min e mensagem quando outro responsável já aprovou.

## Validação

- [ ] Aprovar no app e na web ao mesmo tempo gera um crédito só, e o segundo vê "já aprovada por …"
- [ ] Fila navegável no TalkBack, com a autonomia como grupo de opções
