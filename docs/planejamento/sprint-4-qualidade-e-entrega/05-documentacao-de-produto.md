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
- [x] Nenhuma regra documentada sem implementação (ou marcada como limitação)

## Cuidados

- **Falta a revisão cruzada.** Quem confere as telas usa a tabela "O que o produto faz, e onde" do [produto](../../produto.md). Quem confere as RPCs usa as seções 16 das [regras de tarefas](../../regras-de-tarefas.md#16-ações-repetidas-e-simultâneas) e 14 da [gamificação](../../gamificacao.md#14-ações-repetidas-conflitos-e-saldo-insuficiente).
- **Os links citam o nome do teste, e não a linha.** A linha muda a cada edição; o nome se acha com uma busca. Quem renomear um teste precisa procurar o nome em `docs/`.
- **"Corrigir autonomia" não tem tela.** A regra está no ADR-002, no domínio e no banco, com testes, mas nem a web nem o app têm o botão. Está nas limitações dos dois documentos. Se a tela entrar, tire a limitação de lá e as notas das seções 4 (regras) e 11 (gamificação).
- **Mais previstos que não existem:** fila de envio offline, desmarcar troca combinada, selo "Família em equipe" e o texto para a tarefa que saiu do dia. Todos estão nas limitações.
- **Dois casos sem teste próprio**, marcados nas tabelas: "Pausar relógio" e dois toques em Começar. O cancelamento da criança ao mesmo tempo que a aprovação também não tem teste em paralelo.
