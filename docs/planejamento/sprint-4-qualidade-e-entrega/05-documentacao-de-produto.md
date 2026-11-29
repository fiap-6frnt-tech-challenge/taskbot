# S4-05 — Documentação de produto, regras e gamificação

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/documentacao-de-produto` |
| **Depende de** | S0-03, S0-04 |
| **Desbloqueia** | S4-08 |

## Contexto

O avaliador confere a coerência entre o documentado e o comportamento da aplicação (briefing p. 18). Os rascunhos do Sprint 0 precisam refletir o que foi de fato implementado.

## Implementação

1. `docs/produto.md`: problema, público, proposta, funcionalidades e divisão web e mobile (a partir da visão geral). Inclui as escolhas de produto, como ícones e ilustrações grandes no lugar de fotos (briefing p. 8).
2. `docs/regras-de-tarefas.md` final:
   - diagrama de estados com os atores;
   - recorrência, edição e histórico; confirmação, revisão e não realização;
   - escolhas, interrupção, temporizador e ajuda;
   - concorrência;
   - cenário feliz e de exceção, com o teste que comprova cada um.
3. `docs/gamificacao.md` final: habilidades, peças, conquistas, trocas, correções, representação por idade, exemplos numéricos e justificativa.
4. Para cada regra, link para o teste (unitário, integração ou E2E).

## Validação

- [ ] Revisão cruzada: o Dev 3 confere as telas contra o documento e o Dev 1 confere as RPCs
- [ ] Nenhuma regra documentada sem implementação (ou marcada como limitação)
