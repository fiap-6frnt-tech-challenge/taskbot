# S1-04 — Domínio: tarefas, recorrência e ocorrências

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/dominio-tarefas` |
| **Depende de** | S0-03 |
| **Desbloqueia** | S1-03, S1-05, S2-05, S2-07 |

## Contexto

Não há casos de uso de CRUD de tarefas, e o "hoje" vem do fuso do servidor (`toIsoDate(new Date())` em `my-day.ts` e `week-board.ts`). O painel conta dias passados sem conclusão como "pendente". Não existe edição: o único caminho é `TaskRepository.delete`.

As regras estão no [ADR-001](../../adr/0001-regras-de-tarefas.md) e em [docs/regras-de-tarefas.md](../../regras-de-tarefas.md). Esta task implementa os campos da tarefa (seção 7), as transições T11 a T14 e as ações A08 e A10.

## Implementação

1. **Primeiro PR (D6): só tipos e portas**, a partir do [contrato do ADR-001](../../adr/0001-regras-de-tarefas.md#contrato-proposto-para-o-s1-04-só-tipos), para o Dev 1 começar o adaptador:
   - `OccurrenceStatus`, `DaySituation`, `ExceptionKind` e `EditScope`;
   - `Task` v2 (`seriesId`, `startsOn`, `endsOn`, `version`, `archivedAt`, `durationMinutes` e `choices` no lugar de `choiceGroup`) e `TaskOccurrence` no lugar de `TaskCompletion`;
   - `TaskRepository` v2 (sem `delete`), `OccurrenceExceptionRepository` e os erros novos;
   - a troca de `aprovada` por `feita` no domínio, nos testes e no Meu dia da web e do app, junto com a migração do S1-01.
2. **Fuso da família:** `Clock.today(timezone)` e `toIsoDate` no fuso da família, com testes nas viradas (23h59 e 00h00). O dia vira à meia-noite desse fuso.
3. **CRUD:**
   - `createTask` e `listTasks` (só as versões vigentes), com a validação da [seção 7](../../regras-de-tarefas.md#7-tarefa-campos-e-atribuição) e o erro `dados_invalidos`: título até 60 caracteres, horário dentro do período, minutos de 1 a 120, recorrência com pelo menos um dia, até 10 etapas, "Eu escolho" com 3 opções e sem etapas, criança da mesma família. A categoria é a habilidade;
   - `updateTask` com `applyTo: "daqui_para_frente"` (P0). O corte é hoje, ou amanhã se a ocorrência de hoje já tem registro ou exceção. Com dias antes do corte, a versão atual termina na véspera e uma nova começa no corte, na mesma série; sem dias antes do corte, a própria versão muda. `version` devolve `conflito_de_versao` na edição simultânea. O "Só hoje" (P1) fica no S2-07;
   - `archiveTask` no lugar de `TaskRepository.delete`: usa o mesmo corte, tira junto as ocorrências adiadas para depois do corte e não mexe no que a criança já enviou.
4. **Ocorrências:**
   - `occurrencesOn(criança, data)`: as versões vigentes cuja recorrência inclui a data, menos as adiadas e as canceladas nesse dia, mais as adiadas para ele, com o "Só hoje" aplicado;
   - `postponeOccurrence` (T11): só numa ocorrência aberta de hoje ou de um dia futuro. A nova data vem depois da prevista e cai num dia em que a tarefa não acontece. O progresso fica;
   - `cancelOccurrence` (T12, "Hoje não") e `restoreOccurrence` (T13, P1);
   - `nao_realizada` calculada (T14): ocorrência aberta com a data efetiva antes de hoje, sem gravação;
   - as ações da criança só valem na ocorrência de hoje, exceto a que estava Em andamento na virada do dia (`acao_nao_permitida`).
5. **Meu dia e painel v2:**
   - usar ocorrências: as adiadas aparecem na nova data, e as canceladas saem do dia;
   - no período, primeiro as tarefas com horário, por horário, e depois as sem horário, na ordem de criação;
   - painel por dia com feito, aguardando, pendente (abertas de hoje e dos próximos dias) e não realizado (abertas dos dias que passaram), sem contar as canceladas;
   - manter a agenda escolar.
6. Erros novos no `DomainError`: `conflito_de_versao`, `acao_nao_permitida` e `dados_invalidos`.
7. **Testes:** um para cada linha do S1-04 nas tabelas de [transições](../../regras-de-tarefas.md#3-transições), [ações](../../regras-de-tarefas.md#4-ações-que-não-mudam-o-estado) e [tentativas proibidas](../../regras-de-tarefas.md#5-tentativas-proibidas), com os nomes previstos lá, mais os [cenários](../../regras-de-tarefas.md#19-cenários-de-teste) E1, E5, E6 e E8.

## Validação

- [ ] Cenário A do briefing em teste (E1): mochila de segunda a sexta, quarta "não realizada", horário alterado na quinta com corte na quinta (ou na sexta, se a de quinta já tinha começado) e segunda a quarta intactas
- [ ] Adiar para um dia em que a tarefa já acontece devolve `acao_nao_permitida`, e "Hoje não" tira a ocorrência do dia e da conta do painel (E5)
- [ ] Virada do dia: a ocorrência que estava Em andamento ainda pode ser enviada e vale para o dia em que começou (E6)
- [ ] Criar uma tarefa hoje não gera "não realizadas" nos dias anteriores
- [ ] Edição simultânea: a segunda gravação recebe `conflito_de_versao`
- [ ] Nenhum `new Date()` nos casos de uso (checar com `git grep`)
