# ADR-001 — Regras de tarefas

| | |
| --- | --- |
| **Status** | proposto |
| **Data** | 2026-11-30 |
| **Autor** | Dev 2 (Domínio e área dos pais) |
| **Task** | [S0-03](../planejamento/sprint-0-fundacao/03-adr-regras-de-tarefas.md) |
| **Briefing** | p. 3 (sem punição), 8 a 10 (rotina e confirmação), 15 (Cenário A), 16 (Cenário B), 18 (o que documentar), 22 e 34 (exceções e ações repetidas) |

As regras completas estão em [docs/regras-de-tarefas.md](../regras-de-tarefas.md), com os diagramas, a tabela de transições e os cenários. Este ADR registra as decisões e o motivo de cada uma.

## Status

**proposto** em 30/11/2026. Passa a **aceito** depois da revisão do Dev 1 (impacto no schema) e do Dev 3 (telas e textos para a criança), até o D3 (02/12). Os [pontos para a revisão](#pontos-para-a-revisão) estão no fim.

## Contexto

O domínio só conhece dois status de conclusão, `aguardando` e `aprovada` (`packages/domain/src/entities/task.ts`). Não há como começar, pausar, revisar, adiar ou cancelar uma tarefa. Um dia sem conclusão conta como "pendente" para sempre no painel (`use-cases/week-board.ts`). `requestHelp` cria a conclusão já como `aguardando`, então uma tarefa que a criança nem terminou vai para a fila. "Eu escolho" existe só como campo (`choiceGroup` e `freeOrder`). Não existe edição: o único caminho é `TaskRepository.delete`, e o `on delete cascade` da migração inicial apaga o histórico de conclusões junto.

O briefing pede uma seção de regras de tarefas com estados, atores, recorrência, edição, confirmação, exceções, escolhas, temporizador, ajuda e ações repetidas (p. 18), e o avaliador confere se o app faz o que o documento diz. Os cenários A (p. 15) e B (p. 16) são o roteiro. Duas restrições moldam a decisão: nada pode punir a criança (p. 3), e o Figma já fixou os nomes dos selos, dos botões e dos textos de edição.

## Decisão

Cada tarefa vira uma **ocorrência por dia**, com seis estados gravados (os selos do Figma) e três situações calculadas (adiada, cancelada e não realizada). Editar uma tarefa cria uma **nova versão a partir de hoje**, e as exceções de um dia ficam numa tabela própria.

1. **A ocorrência é a unidade.** Ela é a tarefa (o combinado) num dia, para uma criança. É calculada pela recorrência e só é gravada na primeira ação da criança (escolher, começar, pedir ajuda ou terminar). A identidade é `(tarefa, data prevista)`, com a chave única `unique (task_id, date)` que já existe.
2. **Seis estados gravados:** `a_fazer`, `em_andamento`, `pausada`, `aguardando`, `em_revisao` e `feita`, com os selos A fazer, Em andamento, Pausada, Aguardando confirmação, Em revisão e Feito. O valor `aprovada` passa a se chamar `feita`, porque a confirmação automática não tem aprovação.
3. **Três situações calculadas, sem gravação.** `adiada` e `cancelada` vêm da tabela de exceções. `nao_realizada` é toda ocorrência aberta (A fazer, Em andamento, Pausada ou Em revisão) de um dia que já passou no fuso da família. Não há job à meia-noite. Aguardando confirmação nunca expira, porque a criança já fez a parte dela.
4. **Atores.** A criança escolhe, começa, avança, pausa, continua, ordena, pede ajuda e termina. O responsável cria, edita, arquiva, aprova, pede "Revisar juntos", adia, cancela ("Hoje não"), desfaz e corrige. O sistema só calcula "não realizada". O backend aplica essa separação ([ADR-003](../planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md)).
5. **Edição "Daqui para frente" (padrão).** A versão atual da tarefa termina na véspera do corte, e uma nova versão da mesma série (`series_id`) começa no corte. O corte é hoje, ou amanhã se a ocorrência de hoje já tem registro ou exceção. Os dias anteriores ficam como estão porque continuam ligados à versão antiga. Se a tarefa ainda não tem nenhum dia antes do corte, a edição muda a própria versão. Arquivar usa o mesmo corte, e nada é apagado.
6. **"Só hoje" (P1).** Vira uma exceção `alterada` na ocorrência do dia, só antes de a criança mexer nela. A tarefa não muda.
7. **Cópia na ocorrência.** O primeiro registro copia o título (ou o da opção escolhida), a habilidade e as peças. A fila, o histórico e o crédito usam a cópia.
8. **Dois níveis de confirmação.** Na "Automática", Terminei leva direto a Feito, com autonomia `sozinho` (ou `com_ajuda`, se a criança pediu ajuda). Em "Responsável confirma", Terminei leva a Aguardando confirmação, e um responsável aprova escolhendo a autonomia. "Enviar foto" é nível futuro (P2) e só entra no enum e no formulário quando for implementado.
9. **Critério de conclusão.** A criança termina depois de marcar todas as etapas, ou direto, se a tarefa não tem etapas. O horário é referência, nunca prazo.
10. **"Revisar juntos".** O responsável devolve uma tarefa que está Aguardando confirmação, e só no dia dela. Nada é creditado nem retirado. A criança continua e envia de novo. Depois de Feito, só valem "Desfazer" (até 10 min) e "Corrigir autonomia" ([ADR-002](./0002-gamificacao.md)).
11. **Adiar e "Hoje não".** Só o responsável, só enquanto a criança não enviou, e só para hoje ou dias futuros. Adiar leva a ocorrência, com o progresso, para uma data depois da prevista em que a tarefa não acontece.
12. **"Eu escolho", 1 de 3.** É uma tarefa com 3 opções (título, ícone e uma dica curta), com o mesmo horário, as mesmas peças e a mesma habilidade, como no Figma ("Qualquer uma vale as mesmas peças"). A escolha fica na ocorrência, pode ser trocada ("Escolher outra") enquanto ela está A fazer e fica valendo a partir de Começar. Substitui o `choiceGroup` repetido em 3 tarefas.
13. **Ordem livre.** A criança reordena, no dia e no período, só as tarefas marcadas com "A criança escolhe a ordem". As outras ficam nos seus lugares. A ordem vale só para aquele dia.
14. **Interrupção.** Sair da tarefa pausa e guarda a etapa e o tempo do relógio. Continuar volta ao mesmo ponto. Se o dia vira com a tarefa aberta na tela, a criança ainda pode enviar, e o envio vale para o dia em que ela começou.
15. **Temporizador.** É só um guia. O fim do tempo não muda o estado, a cor, as peças nem a evolução. Toca o sino suave, se o som estiver ligado.
16. **Pedido de ajuda.** Marca `helpRequested` na ocorrência e gera o alerta `ajuda`, que a família não pode desligar. Se a tarefa está Em andamento, ela pausa (selo "Pausada · pediu ajuda") até a criança voltar. Nunca é estado de falha. Na fila, a autonomia já vem marcada em "Com ajuda", e o responsável pode trocar.
17. **Ações repetidas.** Repetir a mesma ação devolve o estado atual, sem efeito novo. Uma ação que o estado não permite devolve `status_invalido`. Uma regra de data, de etapa ou de prazo devolve `acao_nao_permitida`. A atomicidade fica nas RPCs ([ADR-004](../planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md)).

### Contrato proposto para o S1-04 (só tipos)

Para o primeiro PR do S1-04 (tipos e portas). Os nomes são sugestão e se ajustam na revisão com o Dev 1.

```ts
export type OccurrenceStatus = "a_fazer" | "em_andamento" | "pausada" | "aguardando" | "em_revisao" | "feita";
/** Situação do dia: o status gravado mais as exceções e a data. Calculada, nunca gravada. */
export type DaySituation = OccurrenceStatus | "adiada" | "cancelada" | "nao_realizada";
export type ExceptionKind = "adiada" | "cancelada" | "alterada";
export type EditScope = "daqui_para_frente" | "so_hoje";

export interface TaskChoice {
  title: string;
  icon: string;
  hint?: string; // "15 min · na mesa da sala"
}

export interface Task {
  // ...campos atuais, sem choiceGroup
  seriesId: TaskId; // id da primeira versão
  version: number; // trava otimista (ADR-004)
  startsOn: string; // AAAA-MM-DD
  endsOn?: string;
  archivedAt?: Date;
  durationMinutes?: number; // "Minutos" no formulário
  choices?: [TaskChoice, TaskChoice, TaskChoice];
}

/** Substitui TaskCompletion. */
export interface TaskOccurrence {
  id: OccurrenceId;
  taskId: TaskId;
  childId: ChildId;
  date: string; // data prevista; com taskId, é a identidade
  status: OccurrenceStatus;
  stepIndex: number;
  elapsedSeconds: number;
  choice?: 0 | 1 | 2;
  helpRequested: boolean;
  title: string; // cópia
  skill: Skill; // cópia
  pieces: number; // cópia
  startedAt?: Date;
  submittedAt?: Date;
  autonomy?: Autonomy;
  approvedBy?: GuardianId;
  approvedAt?: Date;
}
```

## Alternativas consideradas

| Alternativa | Por que não |
| --- | --- |
| Estados "falhou" ou "atrasada" | Punem a criança (briefing p. 3). "Não realizada" é neutra, só os pais veem e não tira nada |
| Gravar as ocorrências futuras numa tabela | Mudar horário ou recorrência viraria migração de dados. O [PLANO](../planejamento/PLANO.md#decisões-adr-resumido) já tinha descartado |
| Gravar "não realizada" com um job à meia-noite (`pg_cron`) | Mais uma peça para operar e testar, com risco de rodar no fuso errado. O cálculo pela data dá o mesmo resultado sem escrita |
| Editar a tarefa no lugar, sem versões | Os dias passados sem registro (as "não realizadas") passariam a mostrar o horário e a recorrência novos. Isso quebra o Cenário A ("os dias anteriores ficam como estão") |
| Tabela `task_versions` separada | Mantém o id estável, mas toda leitura precisa juntar tarefa e versão. O `series_id` em `tasks` dá a mesma agregação com uma tabela só |
| "Eu escolho" como 3 tarefas com o mesmo `choiceGroup` (modelo atual) | Cada opção teria recorrência, horário, peças e habilidade próprios, e seria preciso validar que são iguais. O Figma mostra o grupo como uma tarefa só ("Atividade da noite · escolha 1 de 3", 19:00, 3 peças) |
| Escolha definitiva no primeiro toque | O Figma tem "Escolher outra" antes de Começar. Trocar de ideia antes de começar faz parte de escolher |
| Pedido de ajuda como estado próprio | Perderia o estado anterior e misturaria marca com fluxo. O selo do Figma já combina "Pausada · pediu ajuda" |
| Temporizador que encerra a tarefa ou marca atraso | Pressão de tempo e punição. No Figma: "O relógio é só um guia. Nada se perde" |
| Aguardando confirmação que expira | Puniria a criança pela demora do responsável |
| "Reprovar" ou "Revisar juntos" tirando peças | Punição. Na fila do Figma, "'Revisar juntos' devolve a tarefa sem tirar nada" |
| Marcar como feita uma ocorrência de dia passado | O histórico mudaria depois de fechado, e o painel da semana deixaria de ser confiável. Fica fora do MVP |

## Consequências

**Positivas**

- O histórico não muda por construção: cada dia aponta para a versão que valia nele. O Cenário A sai sem migração de dados.
- Cada pergunta tem um lugar só: o estado gravado, a exceção ou o cálculo pela data.
- Não há escrita em lote nem job agendado. O Supabase gratuito não precisa de `pg_cron`.
- Os nomes do domínio são os do Figma. O avaliador encontra no app o que está no documento.
- Cada transição tem ator e teste previsto ([tabela](../regras-de-tarefas.md#3-transições)).

**Negativas e trade-offs**

- Toda leitura de dia (Meu dia, painel e fila) precisa da data no fuso da família e junta versões, exceções e registros. Para não espalhar essa lógica, uma função pura do domínio (`occurrencesOn`) faz esse cálculo para as duas plataformas.
- Cada edição de uma tarefa com histórico cria uma linha nova em `tasks`. A lista "Rotina combinada" mostra só as versões vigentes.
- Trocar `choiceGroup` por `choices` mexe na entidade, nas fixtures e na migração.
- Há mais estados para testar: 14 transições, 11 ações que não mudam o estado e as tentativas proibidas.
- Não há conclusão retroativa. Se a criança fez e esqueceu de marcar, o dia fica "não realizada" (neutra, sem efeito nas peças).

**Pendências**

- ADR-002, resolvido em 30/11: pontos por autonomia, e as regras de "Desfazer" e "Corrigir autonomia" ([ADR-002](./0002-gamificacao.md)).
- ADR-004: RPCs com guarda de status, chave única por efeito e versão da tarefa.
- Figma, resolvido em 30/11: o "Selo de status" ganhou "Pausada" sem ajuda (o selo antigo virou "Pausada · pediu ajuda") e os selos neutros Adiada, Cancelada e Não realizada, com símbolo e texto, nos dois modos. O "Cartão de tarefa" ganhou o estado "Em revisão" no Ateliê e no Laboratório.
- P1: "Só hoje" (S2-07) e "Desfazer" de adiar ou cancelar. P2: "Enviar foto". Fora do MVP: conclusão retroativa.

### Impacto nas próximas tasks

| Task | O que muda |
| --- | --- |
| [S1-01](../planejamento/sprint-1-nucleo/01-migracao-v2.md) | Enum da ocorrência: `a_fazer` (padrão), `em_andamento`, `pausada`, `aguardando`, `em_revisao` e `feita` (`alter type ... rename value 'aprovada' to 'feita'`). Em `tasks`: `series_id`, `starts_on`, `ends_on`, `version`, `archived_at`, `duration_minutes` e `choices jsonb` no lugar de `choice_group`; sem coluna `category`, porque a categoria é a habilidade. Na ocorrência: `step_index`, `elapsed_seconds`, `choice`, `started_at`, `submitted_at` e a cópia de `title`, `skill` e `pieces`. `occurrence_exceptions` com `unique (task_id, date)`. A tabela `task_choices` sai (a escolha fica na ocorrência); `day_orders` fica. Em `alerts`: `data jsonb` (etapa do pedido de ajuda) |
| [S1-04](../planejamento/sprint-1-nucleo/04-dominio-tarefas-e-ocorrencias.md) | Tipos acima; `occurrencesOn`; `updateTask` com `applyTo` e corte; `archiveTask` no lugar de `TaskRepository.delete`; `postponeOccurrence` e `cancelOccurrence`; "não realizada" calculada; no Meu dia, as tarefas sem horário vão para o fim do período; painel com feito, aguardando, pendente e não realizado, sem contar as canceladas; erro novo `dados_invalidos` para o formulário |
| [S1-05](../planejamento/sprint-1-nucleo/05-dominio-execucao-e-escolhas.md) | `requestHelp` não cria mais ocorrência `aguardando`; pedir ajuda em andamento pausa. `chooseOption` no lugar de `chooseTask`: a escolha pode ser trocada até Começar. A validação "escolher duas vezes devolve a primeira escolha" passa a ser "escolher de novo depois de Começar não muda a escolha" |
| [S2-05](../planejamento/sprint-2-rotina-e-confirmacao/05-web-painel-da-semana.md) | Contagens e selos neutros; ações "Adiar" e "Hoje não" com as regras deste ADR |
| [S2-06](../planejamento/sprint-2-rotina-e-confirmacao/06-web-fila-de-confirmacao.md) | "Revisar juntos" só no dia da ocorrência; nos dias passados, a fila mostra só "Aprovar" |
| [S2-07](../planejamento/sprint-2-rotina-e-confirmacao/07-web-tarefas.md) | Opções do "Eu escolho" no formulário; campo "Minutos"; aviso quando o corte é amanhã ("Lia já começou a de hoje, então a mudança vale a partir de amanhã") |
| [S2-11](../planejamento/sprint-2-rotina-e-confirmacao/11-app-tarefa-guiada-e-foco.md) | Pedir ajuda pausa a tarefa e o relógio; o relógio vem da etapa ou dos "Minutos" da tarefa |
| [S2-12](../planejamento/sprint-2-rotina-e-confirmacao/12-app-eu-escolho.md) | "Escolher outra" só até Começar |

## Pontos para a revisão

**Dev 1 (schema)**

- Versões em `tasks` (`series_id`, `starts_on` e `ends_on`) em vez de uma tabela `task_versions`.
- A ocorrência adiada mantém a `date` prevista (identidade), e a nova data fica só na exceção. As consultas por período juntam as duas.
- "Não realizada" calculada na leitura, sem `pg_cron`.
- Renomear `aprovada` para `feita` e, se fizer sentido, `task_completions` para `task_occurrences`.
- Um alerta de ajuda aberto por ocorrência (`unique` parcial onde `read_at is null`).

**Dev 3 (telas e textos)**

- Textos novos para a criança: Em revisão, tarefa que saiu do dia e fim do relógio ([lista](../regras-de-tarefas.md#17-sem-punição)).
- Pedir ajuda pausa a tarefa, como no cartão "Pausada · pediu ajuda" do Figma.
- "Escolher outra" só até Começar; depois disso, o botão some.

## Referências

- Briefing: p. 3 (Montessori, motivação interna e consequências lógicas), p. 8 a 10 (Meu dia, tarefa guiada, Eu escolho, foco, ajuda, fila e CRUD), p. 15 e 16 (cenários A e B), p. 18 (o que documentar), p. 22 e 34 (exceções e ações repetidas).
- Figma: [Cartão de tarefa](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=18-1183) (10 estados, Ateliê e Laboratório), [Botões, selos e etiquetas](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=1-5), [Pais · Tarefas](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=85-3827), [Fila de confirmação](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=26-1812), [Tarefa guiada](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=82-2327) e [Eu escolho](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=82-2683).
- Código: `packages/domain/src/entities/task.ts`, `use-cases/complete-task.ts`, `use-cases/request-help.ts`, `use-cases/approve-completion.ts`, `use-cases/my-day.ts`, `use-cases/week-board.ts` e `supabase/migrations/20261128000000_init.sql`.
- Plano: [Regras propostas](../planejamento/PLANO.md#regras-propostas-a-confirmar-nos-adrs-do-sprint-0) e [O que o Figma completo acrescenta](../planejamento/PLANO.md#o-que-o-figma-completo-acrescenta).
