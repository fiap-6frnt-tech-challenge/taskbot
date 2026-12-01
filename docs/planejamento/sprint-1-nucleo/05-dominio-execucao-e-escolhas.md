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

Hoje só existem `completeTask` e `requestHelp`, sem início, etapas, pausa, revisão nem escolhas. `requestHelp` cria a conclusão já como `aguardando`, então uma tarefa que a criança nem terminou vai para a fila. `choiceGroup` e `freeOrder` existem na entidade, mas nenhuma regra os usa.

As regras estão no [ADR-001](../../adr/0001-regras-de-tarefas.md) e em [docs/regras-de-tarefas.md](../../regras-de-tarefas.md). Esta task implementa as transições T01 a T09 e as ações A01 a A06. Desfazer e corrigir a autonomia (T10 e A11) ficam no S1-06.

## Implementação

1. **Execução** (T01 a T09):
   - `startTask`: A fazer → Em andamento, na etapa 1, só na ocorrência de hoje. No "Eu escolho", exige uma opção escolhida;
   - `advanceStep`: recebe a etapa esperada, então dois toques avançam uma etapa só;
   - `pauseTask` e `resumeTask`: guardam e devolvem a etapa e o tempo do relógio (`elapsedSeconds`). `resumeTask` também tira a ocorrência de Em revisão, com as etapas ainda marcadas;
   - `submitTask` (substitui `completeTask`): só com todas as etapas marcadas, ou sem etapas; antes disso, `acao_nao_permitida`. Na "Automática", vai para Feito na hora, com `sozinho` ou `com_ajuda`. Em "Responsável confirma", vai para Aguardando confirmação e avisa a fila. Aceita a ocorrência que estava Em andamento na virada do dia;
   - `reviewTogether`: Aguardando confirmação → Em revisão, só no dia da ocorrência, sem mexer em saldo nem evolução;
   - `approveCompletion` e `approveInBatch`: só em Aguardando confirmação (fora disso, `status_invalido`); repetir devolve o estado atual;
   - `requestHelp`: marca `helpRequested` e avisa os responsáveis com a etapa. Em andamento, pausa; nos outros estados abertos, o estado não muda. Nunca cria ocorrência `aguardando`. Sem tarefa, gera só o alerta. Um alerta aberto por ocorrência.
2. **Temporizador:** o relógio vem de `TaskStep.durationSeconds` da etapa atual ou, se ela não tem, de `Task.durationMinutes`. O fim do tempo não muda estado, peças nem evolução: a regra pura `timerFinished` só gera o aviso.
3. **Eu escolho:**
   - `chooseOption(childId, taskId, date, choice)`: a tarefa tem 3 opções (`Task.choices`), e a escolha fica na ocorrência. Em A fazer, a mesma opção não muda nada, e outra opção troca a escolha ("Escolher outra"). Depois de Começar, outra opção devolve `status_invalido`. As opções não escolhidas não viram ocorrência;
   - `reorderDay(childId, date, period, taskIds)`: só hoje e só entre as tarefas com ordem livre do período. As outras ficam nos seus lugares.
4. **Meu dia:** o destaque é a primeira ocorrência aberta na ordem do dia, já com a ordem livre aplicada. A tarefa com opções aparece como um cartão "Eu escolho!" até a escolha e, depois, como a opção escolhida.
5. **Fixtures:** "Atividade da noite" (Lia, todo dia, noite, 19:00, Ajudar em casa, 3 peças), com as opções "Montar quebra-cabeça", "Desenhar uma invenção" e "Ajudar no jantar", para os testes e o modo demonstração.
6. **Testes:** um para cada linha do S1-05 nas tabelas de [transições](../../regras-de-tarefas.md#3-transições), [ações](../../regras-de-tarefas.md#4-ações-que-não-mudam-o-estado) e [tentativas proibidas](../../regras-de-tarefas.md#5-tentativas-proibidas), com os nomes previstos lá, mais os [cenários](../../regras-de-tarefas.md#19-cenários-de-teste) F1, E2, E3, E4 e E7.

## Validação

- [ ] Cenário B do briefing em teste (E2): Lia pede ajuda, continua e envia; a mochila vai para a fila e a escova vai direto para Feito, as duas com `com_ajuda`
- [ ] Pedir ajuda antes de terminar nunca manda a tarefa para a fila
- [ ] "Escolher outra" troca a opção até Começar; depois, a escolha não muda (`status_invalido`)
- [ ] "Revisar juntos" não altera saldo nem evolução
- [ ] O fim do relógio não muda o estado
- [ ] Toda linha do S1-05 nas tabelas do ADR-001 tem teste, inclusive as tentativas proibidas
