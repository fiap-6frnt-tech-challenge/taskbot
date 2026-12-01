# Regras de tarefas

> **Rascunho** do [S0-03](./planejamento/sprint-0-fundacao/03-adr-regras-de-tarefas.md) (30/11/2026). A decisão e as alternativas estão no [ADR-001](./adr/0001-regras-de-tarefas.md). No S4-05, este documento vira a seção "Regras de tarefas" que o README precisa ter (briefing p. 45).

Este documento descreve como uma tarefa nasce, muda de estado e entra no histórico, quem pode fazer cada ação e o que acontece nas exceções. Cada transição tem um teste previsto, que vira caso de teste no S1-04 e no S1-05.

**Em resumo**

- A tarefa é o combinado. A ocorrência é a tarefa num dia.
- Nada pune a criança: não existe "falhou" nem "atrasada", o relógio não encerra nada e pedir ajuda também vale.
- O passado não muda. A edição vale daqui para frente, e nada é apagado.
- Repetir uma ação não repete o efeito.

## 1. Vocabulário

| Termo | O que é | No código |
| --- | --- | --- |
| Tarefa | O combinado criado pelo responsável: título, etapas, recorrência, horário, confirmação, peças e criança | `Task` |
| Versão | Cada edição "Daqui para frente" de uma tarefa que já tem dias passados cria uma versão nova da mesma série. Em cada dia, vale uma versão só | `Task` com o mesmo `seriesId`, de `startsOn` a `endsOn` |
| Ocorrência | A tarefa num dia, para uma criança. É calculada pela recorrência e gravada na primeira ação | `TaskOccurrence` (hoje, `TaskCompletion`) |
| Data prevista | O dia em que a recorrência põe a ocorrência. Junto com a tarefa, é a identidade da ocorrência | `date` |
| Data efetiva | A data prevista, ou a nova data, se a ocorrência foi adiada. "Ocorrência de hoje" é a que tem a data efetiva hoje | calculada |
| Exceção | Mudança num dia só: adiar, cancelar ("Hoje não") ou alterar só hoje | `OccurrenceException` |
| Ocorrência aberta | A fazer, Em andamento, Pausada ou Em revisão: a criança ainda não enviou | — |
| Hoje | A data no fuso da família (`America/Sao_Paulo` por padrão). O dia vira à meia-noite desse fuso | `Clock` e `families.timezone` |

## 2. Estados da ocorrência

Os estados gravados usam os selos do Figma ([Botões, selos e etiquetas](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=1-5) e [Cartão de tarefa](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=18-1183)). Ateliê e Laboratório têm os mesmos estados; só o texto muda (no Laboratório, a tarefa é uma "missão").

| Estado | Valor | Selo e carimbo no Figma | O que significa |
| --- | --- | --- | --- |
| A fazer | `a_fazer` | A fazer | A criança ainda não começou. No "Eu escolho", ela pode já ter escolhido a opção |
| Em andamento | `em_andamento` | Em andamento | A criança começou. A etapa atual fica guardada |
| Pausada | `pausada` | Pausada, ou Pausada · pediu ajuda | A criança saiu da tarefa ou pediu ajuda. Ela volta ao mesmo ponto |
| Aguardando confirmação | `aguardando` | Aguardando confirmação · carimbo Enviado | A criança terminou, e a tarefa espera um responsável |
| Em revisão | `em_revisao` | Em revisão | O responsável pediu para olharem juntos. A criança continua e envia de novo |
| Feito | `feita` | Feito · carimbo Concluído (automática) ou Aprovado (responsável) | Contou: peças e evolução creditadas |

Estas três situações são calculadas, não são gravadas e só aparecem para os responsáveis, com os selos neutros Adiada, Cancelada e Não realizada:

| Situação | Valor | Como se calcula | Como aparece |
| --- | --- | --- | --- |
| Adiada | `adiada` | Exceção `adiada`, com a nova data | No dia previsto, "Adiada para sex". Na nova data, a ocorrência aparece com o estado e o progresso que tinha |
| Cancelada | `cancelada` | Exceção `cancelada` ("Hoje não") | "Cancelada". Sai do dia da criança e não entra na conta do painel |
| Não realizada | `nao_realizada` | Ocorrência aberta com a data efetiva antes de hoje | "Não realizada", em cor neutra, no painel e no histórico. A criança nunca vê |

### Execução e confirmação

```mermaid
stateDiagram-v2
  state "A fazer" as a_fazer
  state "Em andamento" as em_andamento
  state "Pausada" as pausada
  state "Aguardando confirmação" as aguardando
  state "Em revisão" as em_revisao
  state "Feito" as feita

  [*] --> a_fazer
  a_fazer --> em_andamento: T01 · criança · Começar
  em_andamento --> pausada: T02 e T03 · criança · sai da tarefa ou pede ajuda
  pausada --> em_andamento: T04 · criança · Continuar
  a_fazer --> aguardando: T05 · criança · Terminei sem etapas (Responsável confirma)
  em_andamento --> aguardando: T05 · criança · Terminei (Responsável confirma)
  a_fazer --> feita: T06 · criança · Terminei sem etapas (Automática)
  em_andamento --> feita: T06 · criança · Terminei (Automática)
  aguardando --> feita: T07 · responsável · Aprovar
  aguardando --> em_revisao: T08 · responsável · Revisar juntos
  em_revisao --> em_andamento: T09 · criança · Continuar
  feita --> aguardando: T10 · responsável · Desfazer, até 10 min
  feita --> [*]
```

### Exceções do dia

```mermaid
stateDiagram-v2
  state "Aberta (A fazer, Em andamento, Pausada ou Em revisão)" as aberta
  state "Adiada" as adiada
  state "Cancelada" as cancelada
  state "Não realizada" as nao_realizada

  [*] --> aberta
  aberta --> adiada: T11 · responsável · Adiar
  adiada --> aberta: na nova data, com o progresso (ou T13 · Desfazer, P1)
  aberta --> cancelada: T12 · responsável · Hoje não
  cancelada --> aberta: T13 · responsável · Desfazer (P1)
  aberta --> nao_realizada: T14 · sistema · o dia passou
  cancelada --> [*]
  nao_realizada --> [*]
```

As saídas de uma ocorrência aberta para Aguardando confirmação e Feito estão no primeiro diagrama.

- **Feito** é o fim. A única volta é o "Desfazer" de uma aprovação, em até 10 minutos ([ADR-002](./adr/0002-gamificacao.md)).
- **Aguardando confirmação nunca expira.** A criança já fez a parte dela, e um responsável pode aprovar no dia seguinte.
- **Em andamento e Pausada** seguem as mesmas regras. Se o app fecha sem avisar, a ocorrência continua Em andamento, e a criança vê "Continuar" do mesmo jeito.
- **Pedir ajuda** é uma marca, não um estado. Em andamento, ela pausa a tarefa (T03). Nos outros estados abertos, o estado não muda (A04).

## 3. Transições

| # | De → Para | Ator | Na tela | Caso de uso | Condições | Teste previsto |
| --- | --- | --- | --- | --- | --- | --- |
| T01 | A fazer → Em andamento | criança | Começar (no Laboratório, Iniciar) | `startTask` | Ocorrência de hoje. No "Eu escolho", com uma opção escolhida. Começa na etapa 1 | S1-05 · "começar leva a ocorrência para em andamento na etapa 1" |
| T02 | Em andamento → Pausada | criança (o app avisa) | Voltar ao dia, Trocar perfil ou app em segundo plano | `pauseTask` | Guarda a etapa e o tempo do relógio | S1-05 · "sair da tarefa pausa e guarda a etapa" |
| T03 | Em andamento → Pausada | criança | Pedir ajuda | `requestHelp` | Marca "pediu ajuda" e cria o alerta `ajuda` | S1-05 · "pedir ajuda em andamento pausa, marca e avisa" |
| T04 | Pausada → Em andamento | criança | Continuar · Voltar à tarefa | `resumeTask` | Ocorrência de hoje. Mesma etapa e mesmo tempo | S1-05 · "continuar volta à mesma etapa" |
| T05 | A fazer ou Em andamento → Aguardando confirmação | criança | Terminei | `submitTask` | "Responsável confirma". Todas as etapas marcadas, ou tarefa sem etapas. Ocorrência de hoje, ou Em andamento na virada do dia. Avisa a fila | S1-05 · "terminar com responsável confirma vai para a fila" |
| T06 | A fazer ou Em andamento → Feito | criança | Terminei | `submitTask` | "Automática". Mesmas condições do T05. Credita na hora, com `sozinho` ou `com_ajuda` | S1-05 · "terminar com automática credita na hora" |
| T07 | Aguardando confirmação → Feito | responsável | Aprovar · Aprovar selecionadas | `approveCompletion` · `approveInBatch` | Escolhe a autonomia. Guarda quem aprovou e quando. Credita uma vez | S1-05 · "aprovar credita uma vez e guarda quem aprovou" |
| T08 | Aguardando confirmação → Em revisão | responsável | Revisar juntos | `reviewTogether` | Só no dia da ocorrência. Não credita nem retira nada | S1-05 · "revisar juntos não altera saldo nem evolução" |
| T09 | Em revisão → Em andamento | criança | Continuar | `resumeTask` | Ocorrência de hoje. As etapas continuam marcadas | S1-05 · "depois da revisão a criança continua e envia de novo" |
| T10 | Feito → Aguardando confirmação | responsável | Desfazer | `undoApproval` | Até 10 minutos, só numa aprovação feita por um responsável. Estorno no extrato (ADR-002) | S1-06 · "desfazer em até 10 minutos devolve à fila" |
| T11 | aberta → Adiada | responsável | Adiar | `postponeOccurrence` | Ocorrência de hoje ou de um dia futuro. A nova data vem depois da prevista e cai num dia em que a tarefa não acontece. O progresso fica | S1-04 · "adiar leva a ocorrência para a nova data com o progresso" |
| T12 | aberta → Cancelada | responsável | Hoje não | `cancelOccurrence` | Ocorrência de hoje ou de um dia futuro | S1-04 · "hoje não tira a ocorrência do dia e da conta do painel" |
| T13 | Adiada ou Cancelada → aberta | responsável | Desfazer (P1) | `restoreOccurrence` | A data prevista ainda não passou, e a ocorrência continua aberta | S1-04 (P1) · "desfazer o adiamento volta para o dia previsto" |
| T14 | aberta → Não realizada | sistema | — (o dia passou) | cálculo em `occurrencesOn` | Data efetiva antes de hoje, no fuso da família. Nada é gravado | S1-04 · "ocorrência aberta de ontem aparece como não realizada" |

## 4. Ações que não mudam o estado

| # | Ação | Ator | Caso de uso | Regra | Teste previsto |
| --- | --- | --- | --- | --- | --- |
| A01 | Fiz este passo | criança | `advanceStep` | Só em Em andamento, na ocorrência de hoje ou na que estava aberta na virada do dia. A chamada leva a etapa esperada, então dois toques avançam uma etapa só | S1-05 · "fiz este passo repetido não pula etapa" |
| A02 | Escolher · Escolher outra | criança | `chooseOption` | Só em A fazer, na ocorrência de hoje. A mesma opção não muda nada; outra opção troca a escolha | S1-05 · "escolher outra troca a opção até começar" |
| A03 | Trocar a ordem | criança | `reorderDay` | Hoje, dentro do período, só entre as tarefas com ordem livre | S1-05 · "reordenar move só as tarefas com ordem livre" |
| A04 | Pedir ajuda em A fazer, Pausada ou Em revisão | criança | `requestHelp` | Marca e avisa. O estado não muda, e a tarefa nunca vai para a fila | S1-05 · "pedir ajuda antes de começar não manda para a fila" |
| A05 | Pedir ajuda fora de uma tarefa | criança | `requestHelp` sem tarefa | Só gera o alerta | S1-05 · "pedido de ajuda geral só gera o alerta" |
| A06 | O relógio acaba | app | `timerFinished` (regra pura) | Só gera o aviso e o sino. Estado, peças e evolução ficam iguais | S1-05 · "fim do relógio não muda o estado" |
| A07 | Pausar relógio | criança | — (só na tela) | O relógio para, e a tarefa continua Em andamento | S2-11 · teste do componente |
| A08 | Editar "Daqui para frente" | responsável | `updateTask` | Corte hoje ou amanhã. Versão nova quando há dias antes do corte. `version` detecta a edição simultânea | S1-04 · "editar o horário na quinta não altera segunda a quarta" |
| A09 | Editar "Só hoje" (P1) | responsável | `updateTask` com `applyTo: "so_hoje"` | Exceção `alterada`, só hoje e só antes de a criança mexer na ocorrência | S2-07 (P1) · "só hoje muda só a ocorrência do dia" |
| A10 | Arquivar | responsável | `archiveTask` | Mesmo corte da edição. Nada é apagado, e o que foi enviado continua na fila | S1-04 · "arquivar tira os próximos dias e mantém o histórico" |
| A11 | Corrigir autonomia | responsável | `correctAutonomy` | Em Feito. A evolução nunca diminui (ADR-002) | S1-06 · "corrigir autonomia não diminui a evolução" |

## 5. Tentativas proibidas

| Tentativa | Resposta | Teste previsto |
| --- | --- | --- |
| Começar ou avançar uma ocorrência Aguardando confirmação ou Feito | `status_invalido`. Tocar em Terminei de novo não é erro: devolve o estado atual, sem efeito | S1-05 |
| Terminei antes da última etapa | `acao_nao_permitida` | S1-05 |
| Ação da criança numa ocorrência de outro dia, exceto marcar as etapas e terminar a que estava Em andamento na virada | `acao_nao_permitida` | S1-04 |
| Aprovar ou "Revisar juntos" fora de Aguardando confirmação | `status_invalido` | S1-05 |
| "Revisar juntos" num dia que já passou | `acao_nao_permitida` | S1-05 |
| Adiar ou "Hoje não" depois que a criança enviou | `status_invalido` | S1-04 |
| Adiar para a data prevista, para antes dela ou para um dia em que a tarefa já acontece | `acao_nao_permitida` | S1-04 |
| Editar, adiar ou cancelar um dia que já passou | `acao_nao_permitida` | S1-04 |
| Trocar a escolha depois de Começar | `status_invalido` | S1-05 |
| Desfazer uma aprovação depois de 10 minutos | `acao_nao_permitida` | S1-06 |
| Criança aprovar, revisar, adiar, cancelar ou editar | Negado no backend: a criança só chama as RPCs dela ([ADR-003](./planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md)) | S2-01 |
| Responsável de outra família, em qualquer ação | `fora_da_familia` | S1-04 |
| Campo do formulário inválido | `dados_invalidos` (código novo) | S1-04 |

## 6. Quem pode fazer o quê

- **Criança**, só nas ocorrências dela e só pelas RPCs da criança (ADR-003): escolher, começar, avançar etapa, pausar, continuar, trocar a ordem, pedir ajuda e terminar.
- **Responsável**, qualquer um da família, todos com as mesmas permissões: criar, editar e arquivar tarefas; aprovar (um a um ou em lote), pedir "Revisar juntos", desfazer e corrigir a autonomia; adiar, "Hoje não" e "Só hoje".
- **Sistema:** só calcula "não realizada" pela data. Não tem ação própria nem job agendado.
- **Ninguém** apaga tarefa ou ocorrência, nem muda um dia que já passou.

O histórico ("Quem fez o quê", `activity_log`) guarda quem fez e quando. Do responsável, guarda todas as ações, com o antes e o depois nas edições. Da criança, guarda terminar, pedir ajuda, escolher e trocar a ordem. Começar, avançar e pausar ficam só na ocorrência, para o histórico não virar ruído.

## 7. Tarefa: campos e atribuição

Os campos são os do formulário "Editar tarefa" do Figma ([Pais · Tarefas](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=85-3827)). Na tela, a mensagem de erro fica perto do campo (S2-07). No domínio, o erro é `dados_invalidos`, com o nome do campo, e cada regra abaixo tem teste no S1-04.

| Campo | Regra |
| --- | --- |
| Título | Obrigatório, até 60 caracteres |
| Ícone | Um dos ícones Duotone do Design System |
| Criança | Obrigatória, uma só, da mesma família (`fora_da_familia`) |
| Categoria | É a habilidade: Estudos, Organização, Autocuidado ou Ajudar em casa. Cada tarefa desenvolve uma, e é ela que faz a peça do robô evoluir (ADR-002) |
| Período | Obrigatório: manhã, tarde ou noite |
| Horário | Opcional, HH:MM, dentro do período: manhã até 11:59, tarde de 12:00 a 17:59 e noite a partir de 18:00 |
| Minutos | Opcional, de 1 a 120. É o tempo sugerido para a tarefa inteira e alimenta o relógio |
| Peças | Número inteiro, de 1 a 10. É o mesmo em qualquer autonomia ([gamificação](./gamificacao.md#4-peças)) |
| Recorrência | Única (uma data, de hoje em diante) ou dias da semana (pelo menos um). Os 7 dias marcados valem como "Todo dia" (`diaria`) |
| Nível de confirmação | "Automática" ou "Responsável confirma". "Enviar foto" fica escondido enquanto for P2 |
| Etapas | Opcionais, uma por linha, até 10, com até 80 caracteres cada |
| A criança escolhe a ordem | Liga a ordem livre ([seção 13](#13-eu-escolho)) |
| Eu escolho | 3 opções, cada uma com título (até 40 caracteres), ícone e uma dica opcional. Tarefa com opções não tem etapas |

**Atribuição**

- Cada tarefa é de uma criança. Para irmãos, cria-se uma tarefa para cada um. Cada um tem a própria rotina e o próprio histórico, sem comparação.
- Trocar a criança numa edição vale daqui para frente, como qualquer edição. Os dias anteriores continuam com a criança antiga.
- A interface (Ateliê ou Laboratório) não muda nenhuma regra.

## 8. Recorrência e ocorrências

- **Tipos:** única (`uma_vez`, com a data), todo dia (`diaria`) e dias da semana (`semanal`, com os dias).
- **Vigência:** cada versão vale de `startsOn` (o dia da criação, ou o corte de uma edição) até `endsOn` (a véspera do corte seguinte ou do arquivamento). Uma tarefa nova não cria dias antes de `startsOn`, então criar uma tarefa hoje não gera "não realizadas" nos dias anteriores da semana.
- **Cálculo do dia** (`occurrencesOn(criança, data)`): as versões vigentes na data cuja recorrência inclui a data, menos as adiadas e as canceladas nesse dia, mais as adiadas para esse dia, com as mudanças de "Só hoje" aplicadas.
- **Gravação:** a ocorrência só ganha uma linha na primeira ação da criança (escolher, começar, pedir ajuda ou terminar). As exceções do responsável vão para a tabela de exceções. Não existem linhas para dias futuros.
- **Uma ocorrência por tarefa e data prevista** (`unique (task_id, date)`). Por isso, uma tarefa não pode ser adiada para um dia em que ela já acontece.

## 9. Horários, períodos e fuso

- "Hoje" é sempre a data no fuso da família, que vem do `Clock` (nunca de `new Date()` no caso de uso). O dia vira à meia-noite desse fuso. A Vercel roda em UTC, por isso o fuso não pode vir do servidor.
- O horário é referência para a ordem e para a linha "agora" do Meu dia. Passar do horário não muda o estado, a cor nem as peças. Não existe "atrasada".
- A criança pode fazer a tarefa a qualquer hora do dia, mesmo fora do período.
- **Ordem no período:** primeiro as tarefas com horário, por horário; depois as sem horário, na ordem de criação. A ordem livre da criança troca só as posições das tarefas com ordem livre ([seção 13](#13-eu-escolho)).
- **Destaque do Meu dia:** a primeira ocorrência aberta nessa ordem, de manhã para a noite.

## 10. Edição e histórico

Numa tarefa que se repete, o formulário pergunta "Essa tarefa se repete. Aplicar a mudança em: **Só hoje** / **Daqui para frente**", com o aviso "Os dias anteriores ficam como estão." "Daqui para frente" vem marcado.

**Daqui para frente (P0)**

1. O corte é **hoje** se a ocorrência de hoje ainda não tem registro nem exceção, ou se a tarefa não acontece hoje.
2. O corte é **amanhã** se a criança já mexeu na de hoje, ou se a de hoje foi adiada, cancelada ou alterada. A de hoje termina como estava, e o formulário avisa: "Lia já começou a de hoje, então a mudança vale a partir de amanhã."
3. Se a tarefa tem dias antes do corte, a versão atual ganha `endsOn` na véspera do corte, e uma versão nova da mesma série começa no corte. Se não tem (`startsOn` no corte ou depois), a própria versão muda.
4. A versão antiga não muda mais. Os dias anteriores ficam com o título, o horário, as etapas e a confirmação que tinham.
5. Uma ocorrência adiada continua sendo da versão em que nasceu, mesmo que a tarefa mude depois.

**Só hoje (P1)**

- Vale só para a ocorrência de hoje e só antes de a criança mexer nela.
- Muda título, ícone, período, horário, minutos, etapas ou peças. Criança, recorrência e confirmação só mudam "Daqui para frente".
- Grava uma exceção `alterada` com os campos mudados. A tarefa não muda, e amanhã a ocorrência segue a tarefa.

**Arquivar**

- Arquivar usa o mesmo corte: a tarefa sai da rotina a partir do corte, e as ocorrências adiadas para depois do corte saem junto.
- O que a criança já enviou continua na fila e pode ser aprovado.
- Nada é apagado. A chave estrangeira das ocorrências para a tarefa passa de `cascade` para `restrict` (S1-01).

**Cópia na ocorrência**

O primeiro registro da ocorrência copia o título, a habilidade e as peças, já com as mudanças de "Só hoje". No "Eu escolho", o título copiado é o da opção escolhida e acompanha a troca até Começar. A fila e o histórico mostram a cópia, e a aprovação credita as peças da cópia.

**Edição simultânea** ([ADR-004](./planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md))

A tarefa tem `version`. Se Ana e Caio salvam a mesma tarefa, a segunda gravação recebe `conflito_de_versao`, e a tela mostra "Esta tarefa foi alterada por Caio às 18h05. Recarregar e aplicar de novo?" (S2-07).

## 11. Confirmação e conclusão

| Nível | Valor | Ao tocar em Terminei | Peças e evolução | Carimbo para a criança |
| --- | --- | --- | --- | --- |
| Automática | `automatica` | Vai direto para Feito, com `sozinho` (ou `com_ajuda`, se pediu ajuda) | Creditadas na hora | Concluído |
| Responsável confirma | `responsavel` | Vai para Aguardando confirmação e avisa a fila | Creditadas na aprovação | Enviado e, depois, Aprovado |
| Enviar foto (P2, futuro) | — | Como "Responsável confirma", com uma foto do resultado | Creditadas na aprovação | Enviado |

**Enviar foto (P2).** Só entra se sobrar tempo, e então com as regras do [PLANO](./planejamento/PLANO.md#o-que-o-figma-completo-acrescenta): a foto mostra o resultado e nunca pessoas, fica num bucket privado da família e é apagada depois da aprovação. Até lá, o valor não existe no enum, e o formulário mostra só os dois níveis.

**Critério de conclusão**

- Com etapas, a criança marca uma por vez ("Fiz este passo"), e na última aparece "Terminei". Terminei antes da última etapa devolve `acao_nao_permitida`.
- Sem etapas, Terminei já aparece em A fazer.
- O tempo gasto não conta: não há bônus por rapidez nem perda por demora.

**Aprovação** (`approveCompletion` e `approveInBatch`)

- Qualquer responsável da família aprova uma ocorrência Aguardando confirmação, de qualquer dia, uma vez só.
- A autonomia já vem marcada: "Com ajuda" se a criança pediu ajuda, "Fez sozinho" nos outros casos. Assim, "Aprovar" confirma com 1 toque. O responsável pode trocar antes de aprovar.
- No lote ("Aprovar selecionadas"), os itens em que a criança pediu ajuda entram como "Com ajuda".
- A ocorrência guarda quem aprovou e quando, e "Aprovadas hoje" mostra essa lista.
- As peças são as mesmas em qualquer autonomia. A evolução da habilidade depende da autonomia (números no ADR-002).

**Revisar juntos** (`reviewTogether`)

- Só o responsável, só em Aguardando confirmação e só no dia da ocorrência. Nos dias que já passaram, a fila mostra só "Aprovar": a criança fez a parte dela e não tem mais como refazer.
- Não credita nem retira nada. O texto da fila diz: "'Revisar juntos' devolve a tarefa sem tirar nada."
- A criança vê o selo Em revisão e o botão "Continuar", com as etapas ainda marcadas. No Figma (Cartão de tarefa, estado Em revisão), o Ateliê mostra "Todos os passos feitos", "Seu responsável quer ver com você" e "Vamos olhar juntos? Depois é só enviar de novo."; o Laboratório mostra "Seu responsável pediu para revisarem juntos. Depois, é só enviar de novo."
- Não há limite de revisões, e a criança não vê quantas foram.
- Se o dia acaba em Em revisão, a ocorrência fica "não realizada", como qualquer ocorrência aberta.

**Depois de Feito** (ADR-002)

- **Desfazer**, até 10 minutos, só numa aprovação feita por um responsável: a ocorrência volta para Aguardando confirmação, e as peças voltam pelo extrato.
- **Corrigir autonomia**, a qualquer momento: a ocorrência continua Feito, e a evolução nunca diminui.
- Na confirmação automática, a família confia no Terminei. Para conferir uma tarefa, o responsável muda o nível para "Responsável confirma" daqui para frente.

## 12. Adiar, "Hoje não" e não realizada

**Adiar** (`postponeOccurrence`)

- Só o responsável, numa ocorrência aberta de hoje ou de um dia futuro. Depois que a criança enviou, não dá mais (`status_invalido`).
- A nova data vem depois da data prevista e cai num dia em que a tarefa não acontece. Se a tarefa já acontece nesse dia (uma tarefa de todo dia, por exemplo), a resposta é `acao_nao_permitida`, e a tela sugere "Hoje não".
- Na nova data, a ocorrência aparece no Meu dia com o estado e o progresso que tinha. Nada se perde.
- Adiar de novo troca a data, e vale a última.

**Hoje não** (`cancelOccurrence`)

- Só o responsável, numa ocorrência aberta de hoje ou de um dia futuro.
- A ocorrência sai do dia da criança. Se ela estava com a tarefa aberta, vê "Essa tarefa saiu do seu dia. Nada se perde." (texto sugerido).
- No painel, aparece "Cancelada", fora da conta do dia.

**Desfazer adiar ou "Hoje não" (P1).** Enquanto a data prevista não passou e a ocorrência continua aberta, o responsável pode desfazer, e a ocorrência volta para o dia previsto.

**Não realizada**

- É toda ocorrência aberta cuja data efetiva já passou, no fuso da família. É calculada na leitura, sem gravação.
- A criança nunca vê: o Meu dia só mostra hoje, e o que não foi feito ontem não volta.
- Para os pais, aparece no painel e no histórico como "Não realizada", em cor neutra, com ícone e texto.
- Não tira peças, não diminui a evolução e não quebra conquista (ADR-002). Não vira dívida.

**Painel da semana** (S2-05), por dia: **feito**, **aguardando**, **pendente** (abertas de hoje e dos próximos dias) e **não realizado** (abertas dos dias que passaram). A adiada conta na nova data, e a cancelada não conta.

## 13. Eu escolho

### Escolher 1 de 3

- É uma tarefa com 3 opções combinadas pelos responsáveis. O horário, as peças e a habilidade são da tarefa e valem para as 3, então a escolha é de vontade, não de conta. No Figma: "Seus responsáveis combinaram estas 3. Qualquer uma vale as mesmas peças e faz o Coração do peito crescer."
- O Meu dia mostra um cartão só: "Eu escolho! Qual você quer fazer?".
- A criança toca numa opção ("Sua escolha"), e a escolha fica gravada na ocorrência (`chooseOption`). Enquanto a ocorrência está A fazer, "Escolher outra" troca a opção. Tocar de novo na mesma opção não muda nada.
- Em "Começar", a escolha fica valendo, e as outras opções saem do dia. Elas não são ocorrências: não aparecem como não realizadas, nem para os pais.
- O histórico mostra a opção escolhida (a cópia do título), e o painel mostra a escolha para os responsáveis.

### Ordem livre

- Vale para as tarefas marcadas com "A criança escolhe a ordem". A criança troca a ordem delas dentro do período, só no dia de hoje (`reorderDay`).
- As tarefas sem ordem livre ficam nos seus lugares. As de ordem livre trocam de posição só entre si.
- A nova ordem muda o destaque do Meu dia, mas não muda estado, peças nem evolução. Texto do Figma: "Ordem trocada. Você decide!"
- A ordem vale só para aquele dia (`day_orders`). No dia seguinte, volta a ordem por horário.
- Arrastar tem alternativa acessível: botões "subir" e "descer" em cada item (S2-12).

## 14. Execução guiada, interrupção e temporizador

**Etapas**

- Uma etapa por vez: "Passo 3 de 5", a barra de etapas e "Fiz este passo". A ocorrência guarda a etapa atual (`stepIndex`).
- "Fiz este passo" manda a etapa que a criança está vendo. Se ela já avançou (dois toques), nada muda.

**Interrupção**

| Situação | O que acontece |
| --- | --- |
| "Voltar ao dia", trocar de perfil ou app em segundo plano | Pausada, com a etapa e o tempo do relógio guardados. "Continuar" volta ao mesmo ponto |
| O app fecha sem avisar | Continua Em andamento. Ao abrir, a criança vê "Continuar" e volta à etapa guardada |
| Sem internet (P1) | A tarefa continua no aparelho, e o envio espera na fila até a conexão voltar ([S2-11](./planejamento/sprint-2-rotina-e-confirmacao/11-app-tarefa-guiada-e-foco.md)) |
| O dia vira com a tarefa aberta na tela | A criança continua marcando as etapas, termina e envia, e o envio vale para o dia em que ela começou. Se ela sair da tarefa antes, a ocorrência fica "não realizada" e não volta ao Meu dia |
| O responsável adia ou toca em "Hoje não" | A tarefa sai do dia. Se foi adiada, o progresso fica guardado para a nova data |
| O responsável edita a tarefa | A de hoje termina com a versão que a criança começou. A mudança vale a partir de amanhã |

**Temporizador**

- Se a etapa atual tem duração própria, o relógio mostra o tempo dela. Se não tem, mostra os "Minutos" da tarefa inteira. Sem nenhum dos dois, não há relógio.
- O anel esvazia sem piscar, e o leitor de tela anuncia só no início, na metade e no fim (S2-11).
- "Pausar relógio" para só o relógio. A tarefa continua Em andamento.
- Quando o tempo acaba, nada muda: estado, cor, peças e evolução ficam iguais. Toca o sino suave (se o som estiver ligado e o baixo estímulo desligado), e aparece "O tempo acabou. Termine no seu ritmo." O relógio não conta tempo extra. No Figma: "O relógio é só um guia: quando acaba, [nome do robô] avisa com um sino suave. Nada se perde."
- No domínio, o fim do tempo é uma regra pura (`timerFinished`), que só gera o aviso.

**Modo foco**

Não muda estado nem regra. O modo foco só retém os avisos do app para a criança até ela sair dele (S2-11). O pedido de ajuda sai normalmente durante o foco.

## 15. Pedido de ajuda

- **Onde:** "Pedir ajuda" em toda tarefa aberta e no botão flutuante das telas da criança. Fora de uma tarefa, o pedido é geral e gera só o alerta, sem ocorrência.
- **Efeito na ocorrência:** marca `helpRequested`, que nunca é apagada. Em andamento, a tarefa vai para Pausada e o relógio para. Em A fazer, Pausada ou Em revisão, o estado não muda. Pedir ajuda nunca manda a tarefa para a fila.
- **O que a criança vê:** o mascote diz "Já avisei!", o selo vira "Pausada · pediu ajuda" e aparece "Pedido de ajuda enviado. Pode respirar, ninguém perde nada por pedir ajuda." (no Laboratório, "Pedido de ajuda enviado ao responsável."), com o botão "Voltar à tarefa".
- **O que o responsável vê:** um alerta `ajuda` na central de alertas, que fica salvo e chega na hora pelo tempo real: "Lia pediu ajuda em Arrumar a mochila · passo 2 de 3". A família não pode desligar esse alerta em "O que avisar". Na fila e no painel, a ocorrência leva a marca "pediu ajuda".
- **Na aprovação:** a autonomia já vem marcada em "Com ajuda", e o responsável pode trocar (por exemplo, se a ajuda foi só um lembrete). As peças são as mesmas. A evolução de "com ajuda" é menor que a de "sozinho", mas nunca é negativa.
- **Repetição:** enquanto o alerta não foi lido, novos toques não criam outro alerta, mas a criança sempre vê a confirmação. Depois que o alerta é lido, um novo pedido gera um alerta novo.

## 16. Ações repetidas e simultâneas

A atomicidade fica nas RPCs do [ADR-004](./planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md). O adaptador em memória segue a mesma regra: repetir a ação devolve o estado atual, e uma ação que o estado não permite devolve `status_invalido`, com quem fez a outra ação e quando.

| Situação | Resultado | Como garantimos |
| --- | --- | --- |
| Dois toques em Começar | Uma ocorrência Em andamento | Começar em Em andamento devolve o estado atual; `unique (task_id, date)` |
| Dois toques em "Fiz este passo" | Avança uma etapa | A chamada leva a etapa esperada |
| Dois toques em Terminei | Um envio e um aviso na fila (ou um crédito, na automática) | Guarda de status na RPC e `unique (kind, ref_id)` no extrato |
| Reenvio depois de ficar sem internet (P1) | Um envio | RPCs idempotentes |
| Ana e Caio aprovam juntos | Um crédito. Quem chega depois vê "Já aprovada por Ana às 18h02" | `update ... where status = 'aguardando' returning` |
| Ana aprova e Caio pede "Revisar juntos" ao mesmo tempo | Vale a primeira. A outra recebe `status_invalido`, com quem e quando | A mesma guarda de status |
| Lote com um item já aprovado | Os outros são aprovados, e o item aparece como já aprovado | Lote numa transação, com guarda por item |
| A criança termina enquanto o responsável toca em "Hoje não" | Vale a primeira | Cancelar só em ocorrência aberta; terminar só sem exceção |
| Pedir ajuda várias vezes | Um alerta aberto por ocorrência | `unique` parcial no alerta aberto |
| Escolher a mesma opção de novo | Nada muda | A escolha fica na ocorrência |
| Adiar de novo | Para a mesma data, nada muda; para outra, vale a última | `unique (task_id, date)` nas exceções |
| Ana e Caio editam a mesma tarefa | A segunda gravação recebe `conflito_de_versao` | `version` na tarefa |
| O responsável edita enquanto a criança faz a de hoje | A criança termina com a versão antiga, e a mudança começa amanhã | Corte do "Daqui para frente" |

## 17. Sem punição

O briefing pede motivação interna e consequências lógicas, na linha Montessori (p. 3). Estas regras valem para qualquer tela e qualquer regra nova:

- **Texto:** a criança nunca lê "falhou", "atrasado", "perdeu", "errou", "não fez" nem "reprovado". "Não realizada" só aparece para os pais. "Em revisão" vira convite ("Vamos olhar juntos?").
- **Cor:** as telas da criança não usam vermelho de erro. Não realizada, Adiada e Cancelada aparecem para os pais em cor neutra, sempre com ícone e texto, nunca só com cor.
- **Peças:** nenhuma regra de tarefa tira peças. Não realizada, "Hoje não", "Revisar juntos", pedir ajuda e o fim do relógio não mexem no saldo nem na evolução. A única saída de peças fora das trocas é o "Desfazer" de um engano do responsável, em até 10 minutos (ADR-002). Para a criança, a tarefa só volta para Aguardando confirmação, sem mensagem de perda.
- **Tempo:** o relógio nunca encerra a tarefa nem conta tempo extra. Rapidez não vale pontos.
- **Sem dívida:** o que não foi feito ontem não volta hoje. Não há contador de dias perdidos nem sequência que se quebra.

Textos novos para a criança, a revisar com o Dev 3:

| Onde | Texto sugerido |
| --- | --- |
| Em revisão | "Vamos olhar juntos? Depois é só enviar de novo." (já no Figma) |
| Tarefa que saiu do dia (adiada ou "Hoje não") | "Essa tarefa saiu do seu dia. Nada se perde." |
| Fim do relógio | "O tempo acabou. Termine no seu ritmo." |

## 18. Cenários do briefing

### Cenário A · A tarefa não é igual todo dia (p. 15)

> Marina arruma a mochila todas as noites da semana e, em alguns dias, escolhe a ordem entre arrumar o quarto, separar o material e organizar os brinquedos. Na quarta, ela não conclui uma atividade. Na quinta, o responsável muda o horário da rotina.

**Como gerar ocorrências de tarefas recorrentes e lidar com alterações?**
As ocorrências são calculadas pela recorrência de cada versão da tarefa e só viram registro na primeira ação da criança ([seção 8](#8-recorrência-e-ocorrências)). A mochila de segunda a sexta é uma tarefa semanal com 5 dias. Quando o responsável muda o horário na quinta, com "Daqui para frente", a versão antiga vale até quarta e a nova começa na quinta ([seção 10](#10-edição-e-histórico)). Segunda a quarta continuam com o horário antigo, inclusive a quarta não realizada. "Só hoje" (P1) mudaria só a quinta, sem mexer na tarefa.

**Como representar uma atividade não realizada, adiada ou cancelada?**
São situações calculadas, não estados ([seção 12](#12-adiar-hoje-não-e-não-realizada)). A quarta de Marina vira "Não realizada" quando o dia passa: aparece para os pais em cor neutra, some do Meu dia dela e não tira nada. "Adiada" é uma exceção com a nova data, e a ocorrência aparece lá com o progresso que tinha. "Cancelada" ("Hoje não") é uma exceção que tira a ocorrência do dia e da conta do painel.

**Como oferecer escolhas sem confundir a criança nem perder o histórico?**
Arrumar o quarto, separar o material e organizar os brinquedos são tarefas com ordem livre: Marina troca a posição delas dentro da noite, e a mochila, sem ordem livre, fica no lugar dela. A ordem vale só para aquele dia e fica gravada. No "Eu escolho", as 3 opções valem as mesmas peças e a mesma habilidade, então a escolha não vira conta. Ela pode trocar de opção até começar; depois, as outras saem do dia sem virar "não realizada". O histórico guarda a opção escolhida e a ordem de cada dia ([seção 13](#13-eu-escolho)).

### Cenário B · A criança precisa de ajuda (p. 16)

> João começa uma atividade guiada e não consegue concluir uma etapa. Ele pede ajuda, depois continua e avisa que terminou. Uma atividade exige confirmação; a outra pode ser concluída sem o responsável.

**Quais estados e níveis de confirmação existem?**
Seis estados gravados (A fazer, Em andamento, Pausada, Aguardando confirmação, Em revisão e Feito) e três situações calculadas (Adiada, Cancelada e Não realizada), na [seção 2](#2-estados-da-ocorrência). Há dois níveis de confirmação: "Automática", em que Terminei já conta, e "Responsável confirma", em que a tarefa espera a aprovação ([seção 11](#11-confirmação-e-conclusão)). Na história de João, a atividade com confirmação vai para Aguardando confirmação, e a outra vai direto para Feito.

**O que acontece quando o temporizador termina ou a execução é interrompida?**
O fim do relógio não muda nada: toca o sino suave, aparece "Termine no seu ritmo", e João continua Em andamento. Se ele sai da tarefa, ela fica Pausada com a etapa e o tempo guardados, e "Continuar" volta ao mesmo ponto. Se o dia acaba antes de ele enviar, a ocorrência fica "não realizada", sem perda ([seção 14](#14-execução-guiada-interrupção-e-temporizador)).

**Como o pedido de ajuda aparece para o responsável?**
Como um alerta na central de alertas, na hora, com a tarefa e a etapa: "João pediu ajuda em Lição de matemática · passo 3 de 5". O alerta fica salvo e não pode ser desligado. Na fila, a tarefa leva a marca "pediu ajuda" e já vem com "Com ajuda" marcado ([seção 15](#15-pedido-de-ajuda)).

**Quando uma tarefa pode ser confirmada, retomada ou revisada?**

- **Confirmada:** quando está Aguardando confirmação, por qualquer responsável, em qualquer dia, uma vez só.
- **Retomada:** quando está Pausada ou Em revisão, pela criança, no dia da ocorrência.
- **Revisada:** quando está Aguardando confirmação, pelo responsável, só no dia da ocorrência ("Revisar juntos"). Depois de Feito, só valem "Desfazer" em até 10 minutos e "Corrigir autonomia".

## 19. Cenários de teste

Os cenários usam a Família Souza das fixtures (`@taskbot/domain/testing`): Lia (8 anos, 12 peças), Ana e Caio. O relógio dos testes fica na quinta, 03/12/2026, e muda com `setNow` quando o cenário pede.

- **Arrumar a mochila:** Lia, segunda a sexta, noite, 19:30, 3 etapas, "Responsável confirma", 3 peças, criada na segunda, 30/11.
- **Escovar os dentes:** Lia, todo dia, manhã, 07:10, 3 etapas (a etapa "Escovar" tem 120 s), "Automática", 1 peça.

Para as exceções da demonstração (briefing p. 34), o vídeo e o E2E usam E1 (edição e não realizada), E3 (interrupção) e E4 (revisão).

### F1 · Cenário feliz: Lia faz a rotina de quinta

- **Dado:** quinta, 03/12. Lia tem 12 peças.
- **Quando:** às 07:10, Lia começa "Escovar os dentes", faz as 3 etapas e toca em Terminei. Às 19:30, começa "Arrumar a mochila", faz as 3 etapas e toca em Terminei. Às 19:40, Ana aprova com "Fez sozinho".
- **Então:** a escova vai para Feito na hora, com o carimbo Concluído, autonomia `sozinho` e saldo 13. A mochila vai para Aguardando confirmação, com o carimbo Enviado e um aviso na fila. Depois da aprovação, fica Feito, com o carimbo Aprovado e saldo 16. Organização evolui por "sozinho", e "Aprovadas hoje" mostra Ana às 19h40. O painel de quinta mostra 2 feitas.
- **Testes:** S1-05 · T01, A01, T05, T06 e T07.

### E1 · Cenário A: quarta não feita e horário mudado na quinta

- **Dado:** Lia fez a mochila na segunda e na terça (Feito). Na quarta, 02/12, ela não abriu a tarefa.
- **Quando:** o relógio passa para quinta, 03/12, 00:00, no fuso da família. Às 18:00 de quinta, Caio muda o horário para 20:00, com "Daqui para frente".
- **Então:** para os pais, a quarta aparece como "Não realizada", em cor neutra. O Meu dia de quinta da Lia não mostra a quarta, e o saldo e a evolução não mudam. A de quinta ainda não tem registro, então o corte é quinta: a versão antiga vale de 30/11 a 02/12, e a nova começa em 03/12, às 20:00. Segunda a quarta continuam às 19:30, com os mesmos estados.
- **Variante:** se Lia já tivesse começado a de quinta, o corte seria sexta, e a de quinta continuaria às 19:30.
- **Testes:** S1-04 · T14 e A08. É o teste do Cenário A que o S1-04 pede.

### E2 · Cenário B: Lia pede ajuda no meio da tarefa

- **Dado:** quinta, com a mochila ("Responsável confirma") e a escova ("Automática").
- **Quando:** de manhã, Lia pede ajuda na etapa "Escovar", volta à tarefa e termina. À noite, começa a mochila, faz a etapa 1 e, na etapa 2 ("Guardar cadernos"), pede ajuda. Depois toca em "Voltar à tarefa", termina as etapas e toca em Terminei. Caio aprova sem mudar a autonomia.
- **Então:** cada pedido deixa a tarefa em "Pausada · pediu ajuda", para o relógio e cria um alerta, como "Lia pediu ajuda em Arrumar a mochila · passo 2 de 3". "Voltar à tarefa" volta para Em andamento na mesma etapa. A escova vai direto para Feito com `com_ajuda`, sem passar pela fila. A mochila vai para Aguardando confirmação com a marca "pediu ajuda" e "Com ajuda" marcado. Depois da aprovação, fica Feito com `com_ajuda` e +3 peças, as mesmas de "sozinho".
- **Testes:** S1-05 · T03, T04, T05, T06 e T07. É o teste do Cenário B que o S1-05 pede.

### E3 · O relógio acaba e a tarefa é interrompida

- **Dado:** quinta de manhã, com a escova.
- **Quando:** Lia passa dos 120 s da etapa "Escovar". Ela marca a etapa, toca em "Voltar ao dia" antes da última etapa e, mais tarde, em "Continuar".
- **Então:** no fim dos 120 s, toca o sino (se o som estiver ligado) e aparece "O tempo acabou. Termine no seu ritmo." O estado continua Em andamento. "Voltar ao dia" deixa a tarefa Pausada na etapa 3, e "Continuar" volta para a etapa 3. Ao terminar, a escova fica Feito, com `sozinho` e +1 peça, como se tivesse terminado no tempo.
- **Testes:** S1-05 · A06, T02 e T04.

### E4 · Revisar juntos, com dois responsáveis ao mesmo tempo

- **Dado:** quinta, 19:35. A mochila está Aguardando confirmação.
- **Quando:** às 19:40, Ana toca em "Revisar juntos". Um segundo depois, Caio toca em "Aprovar" no celular dele.
- **Então:** vale o pedido de Ana, e a mochila fica Em revisão, sem nada creditado. Caio recebe `status_invalido` e vê "Ana pediu para revisar juntos às 19h40", e o item sai da fila dele. Lia vê Em revisão e "Continuar", com as etapas marcadas. Ela ajeita a mochila e toca em Terminei, e a tarefa volta para Aguardando confirmação. Caio aprova, com um crédito só, de 3 peças.
- **Testes:** S1-05 · T08, T09, T05 e T07. A aprovação simultânea contra o banco fica no S2-01.

### E5 · Adiar e "Hoje não"

- **Dado:** uma tarefa nova, "Regar as plantas" (Lia, terça e quinta, tarde, 17:00, "Responsável confirma", 3 peças). Na quinta, às 16:00, ela e a mochila estão A fazer.
- **Quando:** Ana adia "Regar as plantas" para sexta. Depois, tenta adiar a mochila para sexta e, em seguida, toca em "Hoje não" na mochila.
- **Então:** "Regar as plantas" sai do dia de quinta da Lia e aparece na sexta, A fazer. No painel de quinta, aparece "Adiada para sex", fora da conta. Adiar a mochila para sexta devolve `acao_nao_permitida`, porque ela já acontece na sexta. "Hoje não" tira a mochila do dia, e o painel mostra "Cancelada", fora da conta. Peças e evolução não mudam, e a mochila de sexta aparece normalmente.
- **Testes:** S1-04 · T11, T12 e a tentativa proibida de adiar para um dia em que a tarefa já acontece.

### E6 · O dia vira com a tarefa aberta

- **Dado:** quinta, 23:50. Lia começa a mochila de quinta.
- **Quando:** ela marca as etapas e toca em Terminei à 00:05 de sexta.
- **Então:** o envio vale para a ocorrência de quinta, que vai para Aguardando confirmação. A mochila de sexta é outra ocorrência e está A fazer. Se Lia tivesse saído da tarefa antes de terminar, a de quinta ficaria "não realizada" e não voltaria ao Meu dia de sexta.
- **Testes:** S1-04 (viradas às 23h59 e às 00h00) e S1-05 · T05.

### E7 · Eu escolho e ordem livre

- **Dado:** "Atividade da noite" (Lia, todo dia, noite, 19:00, Ajudar em casa, 3 peças), com as opções "Montar quebra-cabeça", "Desenhar uma invenção" e "Ajudar no jantar". Na sexta, "Arrumar o quarto", "Separar o material" e "Organizar os brinquedos", sem horário e com ordem livre, ficam na noite junto com a mochila (19:30, sem ordem livre).
- **Quando:** na quinta, Lia escolhe "Desenhar uma invenção", toca em "Escolher outra" e fica com "Ajudar no jantar". Ela toca em Começar e, depois, tenta escolher outra opção. Na sexta, Lia põe "Organizar os brinquedos" em primeiro.
- **Então:** a escolha troca enquanto a ocorrência está A fazer. Depois de Começar, vale "Ajudar no jantar": "Escolher outra" some, e o domínio devolve `status_invalido` se receber outra opção. As outras duas opções não aparecem como não realizadas, e o histórico mostra "Ajudar no jantar". Na sexta, a mochila continua na posição dela, e "Organizar os brinquedos" passa à frente das outras duas. Essa ordem vale só na sexta, e peças e evolução não mudam.
- **Testes:** S1-05 · A02, A03 e a tentativa proibida de trocar a escolha depois de Começar.

### E8 · Ações repetidas e edição simultânea

- **Dado:** quinta, com a mochila.
- **Quando:** às 18:00, Lia toca duas vezes em Terminei. Às 18:02, Ana e Caio tocam em "Aprovar" quase juntos. Depois, os dois abrem "Editar tarefa" da mochila. Caio salva às 18:05, e Ana salva em seguida, sem recarregar.
- **Então:** há um envio e um aviso na fila, e um crédito só, de 3 peças. Caio vê "Já aprovada por Ana às 18h02". Ana recebe `conflito_de_versao` e vê "Esta tarefa foi alterada por Caio às 18h05. Recarregar e aplicar de novo?".
- **Testes:** S1-05 (repetição no domínio) e S1-04 (`conflito_de_versao`). As mesmas chamadas em paralelo contra o banco ficam no S2-01.
