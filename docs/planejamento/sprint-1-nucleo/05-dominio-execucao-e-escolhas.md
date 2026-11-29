# S1-05 — Domínio: execução guiada e "Eu escolho"

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/dominio-execucao` |
| **Depende de** | S1-04 |
| **Desbloqueia** | S2-06, S2-11, S2-12, S3-08 |

## Contexto

Hoje só existem `completeTask` e `requestHelp`, sem início, etapas, pausa, revisão nem escolhas. `choiceGroup` e `freeOrder` existem na entidade, mas nenhuma regra os usa.

## Implementação

1. **Execução:** `startTask`, `advanceStep`, `pauseTask` e `resumeTask`, `submitTask` (automática ou para a fila), `reviewTogether` (responsável devolve sem tirar nada), `requestHelp` (marca, não estado).
2. **Temporizador:** duração por etapa vem de `TaskStep.durationSeconds`; o fim do tempo não muda o estado (regra pura `timerFinished` só gera o aviso).
3. **Eu escolho:** `chooseTask(childId, date, choiceGroup, taskId)` (1 por grupo e dia; as outras opções somem do dia) e `reorderDay(childId, date, period, taskIds)` só para tarefas com ordem livre.
4. **Meu dia:** destaque = primeira ocorrência não feita respeitando a ordem escolhida; grupos de escolha aparecem como um cartão "Eu escolho!".
5. Testes por transição (tabela do ADR-001), inclusive transições proibidas (`status_invalido`).

## Validação

- [ ] Cenário B do briefing em teste: João pede ajuda, continua, envia; uma tarefa vai para a fila e a outra é aprovada automaticamente
- [ ] Escolher duas vezes no mesmo grupo e dia devolve a primeira escolha (idempotente)
- [ ] "Revisar juntos" não altera saldo nem evolução
