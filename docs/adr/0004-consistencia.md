# ADR-004 — Consistência e concorrência

| | |
| --- | --- |
| **Status** | aceito |
| **Data** | 2026-12-05 |
| **Autor** | Dev 1 (Dados, segurança e plataforma) |
| **Task** | [S0-05](../planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md) |
| **Briefing** | p. 17 (Cenário C), 20 (Cenário E), 22 (regras claras e consistentes de crédito, progresso e troca), 29 (testes de integração de consistência e ações repetidas), 34 (ações repetidas e saldo insuficiente) |

As regras de produto para ações repetidas e simultâneas já estão nas [regras de tarefas](../regras-de-tarefas.md#16-ações-repetidas-e-simultâneas) e na [gamificação](../gamificacao.md#14-ações-repetidas-conflitos-e-saldo-insuficiente). Este ADR decide **como o banco garante** essas regras e registra o motivo de cada escolha. As permissões de cada papel estão no [ADR-003](./0003-acesso-da-crianca.md).

## Status

**aceito** em 05/12/2026. Os [pontos para a revisão](#pontos-para-a-revisão) do fim não mudam as decisões. São ajustes de portas (Dev 2) e de telas (Dev 3), feitos nas tasks do Sprint 1 e do Sprint 2.

- "Desfazer por até 10 minutos, com estorno no extrato" ✅ foi aceito pelo time em 28/11 e está no [ADR-002](./0002-gamificacao.md). Aqui entra só a garantia no banco.
- A guarda de status foi validada no [Spike A](./spikes/a-sessao-da-crianca.md): de duas aprovações simultâneas da mesma conclusão, só uma passou.

## Contexto

O código atual faz ler-modificar-gravar em toda regra crítica:

- **Aprovar** (`use-cases/approve-completion.ts`):
  - lê a conclusão e confere se ainda não foi aprovada;
  - grava a criança com as peças e os pontos somados (`children.save(applyApproval(...))`);
  - grava a conclusão.

  São duas gravações separadas. Se Ana e Caio aprovam juntos, os dois leem `aguardando` e os dois creditam. Ou um soma por cima do outro, e uma atualização se perde.
- **Aprovar em lote:** `approveInBatch` é um laço sem transação. Uma falha no meio deixa parte do lote aprovada.
- **Terminar na confirmação automática** (`complete-task.ts`): faz o mesmo ler-modificar-gravar e avisa a fila depois de gravar. O aviso pode se perder, ou sair sem a gravação.
- **Trocas** (`redemptions.ts`):
  - `requestRedemption` confere `child.pieces` sem reservar nada, e pedir de novo cria outro pedido;
  - `decideRedemption` debita com ler-modificar-gravar.
- **Edição:** `TaskRepository.save` faz `upsert` por cima. Se dois responsáveis editam a mesma tarefa, a última gravação vence, sem aviso.
- **Adaptador:** `packages/supabase-adapter/src/repositories.ts` grava tudo com `upsert` direto nas tabelas.
- **Datas:** `toIsoDate` usa o fuso do servidor. A RPC de teste do Spike A usou `current_date`, que no Supabase é UTC. Depois das 21h em Brasília, "hoje" vira amanhã.

O briefing pede:

- regras de crédito, progresso e troca claras e consistentes (p. 22);
- testes de integração com ações repetidas (p. 29);
- a demonstração de ações repetidas e de saldo insuficiente (p. 34).

Os cenários C (p. 17, correção e dois responsáveis) e E (p. 20, trocas) são o roteiro. Web e app falam com o mesmo Supabase, e o app chama o banco direto, sem um servidor nosso no meio.

## Decisão

Toda ação que muda o estado, o saldo, os pontos ou mais de uma linha roda numa **RPC do Postgres, numa transação só**, com **guarda de status**, **chave única por efeito** e **uma fila por criança**. O app nunca lê o estado para depois gravar.

1. **RPC atômica para toda regra crítica.**
   - As ações da criança, as decisões do responsável, a edição e o arquivamento de tarefas e as trocas passam pelas RPCs do [catálogo](#catálogo-das-rpcs).
   - Os cadastros simples ficam como escrita direta, com a RLS do responsável ([ADR-003](./0003-acesso-da-crianca.md)): criar tarefa, criança e experiência, editar criança, experiência e família, a agenda escolar e marcar um alerta como lido.
   - **O que a ação causa entra na mesma transação:** o extrato, os pontos, o bônus, as conquistas, o alerta e o `activity_log`.
     - Nas RPCs, quem grava é a própria função.
     - Nas escritas diretas, um gatilho na tabela grava o `activity_log`.
     - Se a ação falha, nada disso fica gravado.
     - O Realtime (`postgres_changes`) só vê o que foi confirmado, então ninguém recebe aviso de uma ação desfeita.
   - Ninguém grava `children.pieces` nem `children.skill_xp`. O saldo é a soma do extrato, e os pontos são a soma das ocorrências ([ADR-002](./0002-gamificacao.md)).
2. **Guarda de status.**
   - Toda transição é um `update … where id = $1 and status = '<esperado>' and <da sessão> returning *`. Só uma chamada encontra o estado esperado.
   - Se o `update` atinge 0 linha, a RPC lê a linha e responde pela regra 3.
   - As outras condições (data, etapa, prazo de 10 minutos e saldo) são conferidas na mesma transação, depois da trava da criança (regra 5).
3. **Repetir não repete o efeito, e quem chega depois sabe quem fez.**
   - **Mesma ação, mesmo ator e mesmos dados:** devolve o estado atual, sem efeito novo. Cobre o toque duplo, as duas abas e o reenvio depois de ficar sem internet (P1).
   - **Outro ator, outra ação ou outros dados, num item que já saiu do estado esperado:** `status_invalido`, com quem fez, quando e o estado atual. Na tela: "Já aprovada por Ana às 18h02" ou "Ana pediu para revisar juntos às 19h40".
   - **Regra de data, de etapa ou de prazo:** `acao_nao_permitida` ([ADR-001](./0001-regras-de-tarefas.md)).

   Um responsável que aprova com outra autonomia uma tarefa já aprovada recebe `status_invalido`. Para mudar a autonomia, existe "Corrigir autonomia".
4. **Chave única por efeito.** É a segunda barreira: mesmo que uma RPC tenha um defeito, o banco recusa o efeito em dobro. As inserções usam `on conflict … do nothing` e leem a linha que já existe.

   | Efeito | Chave |
   | --- | --- |
   | Uma ocorrência por tarefa e dia | `unique (task_id, date)` |
   | Uma exceção por ocorrência | `unique (task_id, date)` em `occurrence_exceptions` |
   | Uma ordem por criança, dia e período | `unique (child_id, date, period)` em `day_orders` |
   | Um crédito, débito, estorno ou bônus por vez | `unique (kind, ref_id, seq)` em `piece_ledger`. O `seq` é o número da aprovação, na tarefa, e quantas vezes o bônus da semana foi dado, no bônus. Na troca, é sempre 1 ([ADR-002](./0002-gamificacao.md)) |
   | Uma conquista por criança | `unique (child_id, key)` em `achievements` |
   | Um pedido aguardando por criança e experiência | `unique (child_id, reward_id) where status = 'aguardando'` |
   | Um alerta aberto por ocorrência | `unique (kind, ref_id) where read_at is null` em `alerts` |
   | Um vínculo por sessão | chave primária `auth_uid` em `child_sessions` |

5. **Uma fila por criança.**
   - Toda RPC que grava dados de uma criança começa travando a linha dela: `select … from children where id = $1 for update`. As ações da mesma criança passam uma de cada vez. As de crianças diferentes continuam em paralelo.
   - **A guarda de status não basta** quando duas ações mexem em linhas diferentes da mesma criança:
     - **Cenário E:** dois pedidos de experiências diferentes, com saldo para um só. Cada um soma o saldo disponível sem ver a reserva do outro, e os dois passariam;
     - **bônus:** duas aprovações que completam o 5º dia da semana. Cada uma veria 4 dias, e o bônus não sairia;
     - **conquista de nível:** duas aprovações que, somadas, passam dos 100 pontos;
     - **envio contra "Hoje não":** a criança termina enquanto o responsável cancela o dia. São tabelas diferentes (ocorrência e exceção);
     - **edição contra Começar:** o corte do "Daqui para frente" depende de a criança já ter mexido na tarefa de hoje.
   - A trava vem num comando antes da leitura do saldo. No `read committed` (o padrão do Postgres), cada comando enxerga o que já foi confirmado. Por isso, a transação que esperou a trava já soma o que a primeira gravou.
   - Quem trava mais de uma criança trava em ordem de id, para duas transações não esperarem uma pela outra (*deadlock*). É o caso do lote e do selo de família.
   - O custo é desprezível na escala de uma família, que faz poucas ações por minuto.
6. **Lote numa transação, com guarda por item.**
   - `approve_in_batch` aprova todos os itens numa transação.
   - Um item já decidido por outro responsável não derruba o lote: ele volta em `ja_decididas`, com quem e quando, e os outros são aprovados.
   - Um erro inesperado (`fora_da_familia`, por exemplo) desfaz o lote inteiro.
   - Os itens em que a criança pediu ajuda entram como "Com ajuda" ([ADR-001](./0001-regras-de-tarefas.md)).
7. **Trava otimista na edição.**
   - A tarefa tem `version`. `update_task` e `archive_task` recebem a versão que o formulário abriu e só gravam com `where version = $esperada`.
   - Toda escrita na tarefa soma 1 em `version`, inclusive encerrar a versão no corte. Assim, a edição que chega depois recebe o conflito mesmo quando a primeira criou uma linha nova.
   - O conflito devolve `conflito_de_versao`, com quem editou e quando. Para isso, a tarefa ganha `updated_by` e `updated_at`. Na tela: "Esta tarefa foi alterada por Caio às 18h05. Recarregar e aplicar de novo?" (S2-07).
8. **Desfazer, corrigir e trocar.** As regras são do [ADR-002](./0002-gamificacao.md). Aqui fica a garantia de cada uma no banco.
   - **Desfazer ✅** (`undo_approval`):
     - a guarda é `status = 'feita'`, `approved_by` preenchido (aprovação de um responsável) e `approved_at > now() - interval '10 minutes'`;
     - o saldo disponível é conferido depois da trava e precisa cobrir o estorno da tarefa e o do bônus, se a semana cair para 4 dias;
     - os estornos usam o mesmo `seq` da aprovação desfeita. A próxima aprovação soma 1 em `approval_seq` e gera lançamentos novos.
   - **Corrigir autonomia** (`correct_autonomy`): os pontos passam a ser `greatest(xp, novo)`. Corrigir de novo para o mesmo valor não muda nada.
   - **Pedir troca** (`request_redemption`):
     - a experiência precisa estar ativa e ser da família;
     - o saldo disponível é conferido depois da trava;
     - sem saldo, devolve `saldo_insuficiente` e não cria nada;
     - pedir de novo devolve o pedido aguardando que já existe.
   - **Decidir** (`decide_redemption`): guarda em `aguardando`. Na aprovação, um lançamento `troca` com `seq = 1`.
   - **Realizar** (`complete_redemption`): guarda em `combinada`. Dá o selo de família a cada criança da família, travadas em ordem de id.
9. **O extrato só cresce.**
   - `piece_ledger` não tem política de escrita para ninguém. Um gatilho recusa `update` e `delete`, inclusive dentro das RPCs.
   - Corrigir é lançar um estorno, nunca editar uma linha.
   - O `activity_log` segue a mesma regra.
10. **"Hoje" no fuso da família e a hora do banco.**
    - Nas RPCs, "hoje" é `(now() at time zone families.timezone)::date`, nunca `current_date`.
    - As RPCs da criança recebem a tarefa e a data prevista, que formam a identidade da ocorrência. Elas conferem a data contra o "hoje" da família, com a exceção da ocorrência Em andamento na virada do dia (ADR-001, E6).
    - Os carimbos (`approved_at`, `submitted_at`) e o prazo de 10 minutos usam o `now()` do banco, e não o relógio do aparelho.
    - O adaptador em memória usa o `Clock` do domínio, com o fuso da família.
11. **Erros com código estável.**
    - A RPC lança `raise exception '<codigo>' using errcode = 'P0001', detail = '<json>'`. O `detail` leva `por`, `em` e `estado` quando há conflito.
    - A API do Supabase devolve o código em `error.message` e o JSON em `error.details`. O adaptador converte em `DomainError`, com o mesmo código e o conflito.
    - Os códigos são os do domínio: `nao_encontrado`, `saldo_insuficiente`, `status_invalido`, `fora_da_familia`, `conflito_de_versao`, `acao_nao_permitida` e `dados_invalidos`. A eles se somam os do [ADR-003](./0003-acesso-da-crianca.md): `convite_invalido`, `pin_bloqueado` e os de papel, que viram `sem_permissao`.
    - **Exceção:** quando a resposta precisa gravar alguma coisa, a RPC devolve um resultado em vez de lançar. O `raise` desfaz a transação. É o caso do contador do PIN em `sign_in_child`.
12. **Domínio e banco com as mesmas regras.**
    - As regras puras ficam no domínio: transições permitidas, pontos por autonomia, nível, bônus e corte da edição. Os testes delas são do S1-04 ao S1-06.
    - As operações atômicas viram **portas de comando** (exemplo abaixo).
      - No Supabase, cada método chama uma RPC.
      - No adaptador em memória, cada método é uma função sem `await` entre ler e gravar, que usa as mesmas regras puras. No Node, isso dá a mesma garantia de atomicidade.
    - Os casos de uso validam a entrada (`dados_invalidos`) e chamam a porta. Eles não leem para depois gravar.
    - **O contrato entre os dois lados é a lista de cenários.** Os mesmos casos (E1 a E8 das regras de tarefas, G1 a G10 da gamificação e os testes abaixo) rodam no domínio com o adaptador em memória e contra o banco no S2-01.

### Catálogo das RPCs

Todas são `security definer`, conferem o papel na primeira linha e filtram pela família ou pela criança da sessão ([ADR-003](./0003-acesso-da-crianca.md)). As que gravam dados de uma criança começam travando a linha dela (regra 5). Os nomes seguem os casos de uso das [regras de tarefas](../regras-de-tarefas.md#3-transições) e da [gamificação](../gamificacao.md#12-trocas).

**Criança**

| RPC | Guarda | Efeito único | Grava junto |
| --- | --- | --- | --- |
| `choose_option(task, date, choice)` | Sem registro ou A fazer; data de hoje | `(task_id, date)` | Opção e cópia do título; log |
| `start_task(task, date)` | Sem registro ou A fazer; sem exceção; data de hoje; no "Eu escolho", com a opção escolhida | `(task_id, date)` | Cópia de título, habilidade e peças no primeiro registro; `started_at` |
| `advance_step(occurrence, expected_step)` | Em andamento; a etapa atual é a esperada | — | Etapa seguinte |
| `pause_task(occurrence, elapsed_seconds)` | Em andamento | — | Pausada, com o tempo do relógio |
| `resume_task(occurrence)` | Pausada ou Em revisão; data de hoje | — | Em andamento, na mesma etapa |
| `request_help(task, date, step)` | Ocorrência aberta, ou nenhuma (pedido geral) | Alerta aberto `(kind, ref_id)` | `help_requested`; Em andamento vira Pausada; alerta `ajuda`; log |
| `submit_task(task, date)` | A fazer (tarefa sem etapas) ou Em andamento na última etapa; sem exceção; hoje, ou Em andamento na virada | `(task_id, date)`; na automática, `(tarefa, ocorrência, seq)` | Aguardando e alerta, ou Feito com peças, pontos, bônus e conquistas; log |
| `reorder_day(date, period, task_ids)` | Data de hoje; só tarefas com ordem livre | `(child_id, date, period)` | Log |
| `request_redemption(reward)` | Experiência ativa da família; saldo disponível ≥ custo | `(child_id, reward_id)` aguardando | Cópia do custo; alerta; log |
| `cancel_redemption(redemption)` | Aguardando | — | Log |
| `mark_achievement_seen(key)` | `seen_at` vazio | — | — |

**Responsável**

| RPC | Guarda | Efeito único | Grava junto |
| --- | --- | --- | --- |
| `approve_completion(occurrence, autonomy)` | Aguardando | `(tarefa, ocorrência, seq)`; bônus; `(child_id, key)` | Feito, `approval_seq + 1`, quem e quando; peças, pontos, bônus e conquistas; log |
| `approve_in_batch(occurrences, autonomy)` | Aguardando, item a item | As mesmas | O mesmo, por item; crianças travadas em ordem de id |
| `review_completion(occurrence)` | Aguardando; data de hoje | — | Em revisão; log |
| `undo_approval(occurrence)` | Feito por um responsável, há até 10 minutos; saldo disponível cobre o estorno | `(estorno, ocorrência, seq)` e o estorno do bônus | Aguardando; pontos a 0; bônus recalculado; log |
| `correct_autonomy(occurrence, autonomy)` | Feito | `(child_id, key)` | Autonomia nova; pontos pelo maior valor; log com o antes e o depois |
| `postpone_occurrence(task, date, new_date)` | Aberta e não enviada; hoje ou futuro; nova data válida | `(task_id, date)` na exceção | Log |
| `cancel_occurrence(task, date)` | Aberta e não enviada; hoje ou futuro | `(task_id, date)` na exceção | Log |
| `update_task(task, expected_version, changes, apply_to)` | `version` igual à esperada | — | Versão nova ou a mesma, `version + 1`; log com o antes e o depois |
| `archive_task(task, expected_version)` | `version` igual à esperada | — | `ends_on` no corte; log |
| `decide_redemption(redemption, approve, scheduled_for)` | Aguardando | `(troca, pedido, 1)` | Combinada com débito, ou Recusada; log |
| `complete_redemption(redemption)` | Combinada | `(child_id, selo:<experiência>)` | Realizada; selo para cada criança da família; log |

As RPCs de acesso (`sign_in_child`, `sign_out_child`, `set_child_pin`, `create_family`, `create_invite`, `revoke_invite` e `accept_invite`) estão no [ADR-003](./0003-acesso-da-crianca.md). As assinaturas, as respostas e os códigos de erro de cada RPC estão em [docs/rpcs.md](../rpcs.md).

### Dois responsáveis aprovam juntos

```mermaid
sequenceDiagram
  autonumber
  actor Ana
  actor Caio
  participant DB as Postgres
  participant RT as Realtime
  Ana->>DB: approve_completion(mochila, sozinho)
  Caio->>DB: approve_completion(mochila, sozinho)
  Note over DB: as duas chamadas entram na fila da Lia (for update na linha dela)
  DB->>DB: Ana passa pela guarda (update ... where status = 'aguardando', 1 linha)
  DB->>DB: grava +3 peças (tarefa, mochila, 1), +25 pontos e o log
  DB-->>Ana: Feito, aprovada por Ana às 18h02
  DB->>DB: Caio espera a trava, e a guarda atinge 0 linha
  DB-->>Caio: status_invalido (por Ana, às 18h02, Feito)
  DB-->>RT: commit da aprovação de Ana
  RT-->>Caio: a mochila sai da fila
```

Caio vê "Já aprovada por Ana às 18h02". Se Ana tocasse duas vezes, o segundo toque devolveria o estado atual, sem novo crédito (regra 3).

### Cenários do briefing

Os pontos de cada cenário estão resumidos como o [PLANO](../planejamento/PLANO.md#ponto-de-partida-auditoria-do-código-2811) e a [gamificação](../gamificacao.md#17-cenários-do-briefing) os registram. As respostas de produto estão nesses documentos. Aqui fica como o banco garante cada uma.

**Cenário C · Correção e dois responsáveis (p. 17)**

| Ponto do cenário | Resposta | Regra |
| --- | --- | --- |
| Dois responsáveis aprovam a mesma tarefa ao mesmo tempo | Um crédito só. A guarda deixa passar uma aprovação, e o extrato recusa o lançamento em dobro. O segundo recebe `status_invalido` e vê "Já aprovada por Ana às 18h02" | 2, 3, 4 e 5 |
| Um responsável aprova e o outro pede "Revisar juntos" | Vale o primeiro. O outro vê "Ana pediu para revisar juntos às 19h40" (E4) | 2 e 3 |
| Corrigir uma aprovação | Desfazer em até 10 minutos, com estorno no extrato e recusado se as peças estão reservadas. Depois, Corrigir autonomia, sem tirar pontos. As duas são RPCs atômicas | 8 |
| Aprovar em lote | Uma transação, com guarda por item. O item já aprovado volta como já decidido, e os outros passam | 6 |
| Editar a mesma tarefa | A segunda gravação recebe `conflito_de_versao`, com quem e quando | 7 |
| Quem fez o quê | A ocorrência guarda quem aprovou e quando. O `activity_log` e o extrato são gravados na mesma transação e não mudam depois | 1 e 9 |
| A tela do outro responsável | O Realtime tira o item da fila. Se ele agir antes do aviso, recebe `status_invalido` com quem e quando | 1 e 3 |

**Cenário E · Recompensas e resgates (p. 20)**

| Pergunta do briefing | Como o banco garante |
| --- | --- |
| Quando os pontos são creditados e quando podem ser utilizados? | No commit da RPC que leva a ocorrência a Feito, junto com o lançamento. O saldo é a soma do extrato, então as peças já contam na leitura seguinte |
| Uma troca precisa de aprovação? Quais são seus estados? | Sim. Cada mudança de estado é uma RPC com guarda: aguardando → combinada, recusada ou cancelada; combinada → realizada |
| Como tratar saldo insuficiente, repetição de uma solicitação e correções? | O pedido confere o saldo disponível depois da trava da criança: sem saldo, `saldo_insuficiente`, e nada é criado. Pedir de novo devolve o mesmo pedido (chave única parcial). Dois pedidos em paralelo sem saldo para os dois: só um passa. Desfazer com as peças reservadas devolve `acao_nao_permitida` |
| Como apresentar o histórico de ganhos, gastos e recompensas? | O extrato só cresce, com quem lançou e quando. Correção é estorno, e cada linha explica o saldo depois dela |

### Contrato proposto para o S1-03 (só tipos)

Os nomes são sugestão e se ajustam na revisão com o Dev 2.

```ts
// errors/index.ts
export type DomainErrorCode =
  | "nao_encontrado"
  | "saldo_insuficiente"
  | "status_invalido"
  | "fora_da_familia"
  | "conflito_de_versao"
  | "acao_nao_permitida"
  | "dados_invalidos"
  | "convite_invalido" // ADR-003
  | "pin_bloqueado" // ADR-003
  | "sem_permissao"; // ADR-003

/** Quem fez a outra ação e quando: "Já aprovada por Ana às 18h02". */
export interface Conflict {
  by: string; // nome de quem fez
  at: Date;
  status: string; // estado atual
}

export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
    public readonly conflict?: Conflict, // em status_invalido e conflito_de_versao
  ) {
    super(message);
    this.name = "DomainError";
  }
}

// ports/index.ts: comandos atômicos. No Supabase, cada método chama uma RPC.
// Em memória, uma função sem await entre ler e gravar, com as regras puras do domínio.
// O ator vem da sessão, e não de um parâmetro.
export interface ApprovalCommands {
  approve(input: { occurrenceId: OccurrenceId; autonomy: Autonomy }): Promise<TaskOccurrence>;
  approveInBatch(input: { occurrenceIds: OccurrenceId[]; autonomy: Autonomy }): Promise<BatchApproval>;
  reviewTogether(input: { occurrenceId: OccurrenceId }): Promise<TaskOccurrence>;
  undo(input: { occurrenceId: OccurrenceId }): Promise<TaskOccurrence>;
  correctAutonomy(input: { occurrenceId: OccurrenceId; autonomy: Autonomy }): Promise<TaskOccurrence>;
}

export interface BatchApproval {
  approved: TaskOccurrence[];
  alreadyDecided: { occurrenceId: OccurrenceId; conflict: Conflict }[];
}

// No mesmo formato: ChildActions (choose, start, advance, pause, resume, requestHelp, submit, reorderDay),
// TaskCommands (update com expectedVersion, archive) e RedemptionCommands (request, cancel, decide, complete).
```

## Alternativas consideradas

| Alternativa | Por que não |
| --- | --- |
| Regras no app, com ler-modificar-gravar (como hoje) | Perde atualização e duplica crédito com dois responsáveis. O app chama o banco direto, então não há um servidor nosso para serializar as chamadas |
| Edge Functions com a regra em TypeScript, reaproveitando o domínio | Para ter transação, a função precisa de uma conexão direta ao Postgres, e não da API. Seria mais uma peça para publicar, testar e manter no plano gratuito. A RPC já roda numa transação, perto dos dados |
| Isolamento `serializable` no lugar da trava | O Postgres recusa uma das transações (`40001`), e alguém precisa repeti-la. A API do Supabase não repete sozinha, então cada cliente teria essa lógica |
| Trava por *advisory lock* (`pg_advisory_xact_lock`) | Funciona igual, mas não aparece nas tabelas. A linha da criança já é o recurso natural da fila |
| Chave de idempotência enviada pelo cliente | Precisa de uma tabela de chaves e de uma limpeza. A guarda de status e as chaves únicas do próprio efeito dão o mesmo resultado sem estado extra |
| Saldo como coluna atualizada por gatilho | Duas fontes para o mesmo número. O [ADR-002](./0002-gamificacao.md) escolheu a soma do extrato |
| Trava pessimista na edição (bloquear o formulário enquanto alguém edita) | Precisa de expiração e de liberar a trava quando a aba fecha. A versão resolve com uma coluna |
| Última gravação vence na edição | Perde a edição de um responsável sem avisar |
| Lote "tudo ou nada" | Um item aprovado por outro responsável derrubaria o lote inteiro |
| Repetição sempre devolve sucesso, de qualquer ator | Caio acharia que a autonomia dele valeu. A resposta precisa dizer quem fez |
| Escrita direta para tudo, com gatilhos para os efeitos | A regra ficaria espalhada em gatilhos, que não devolvem um resultado ao cliente. Os erros `status_invalido` com quem e quando seriam difíceis de montar |

## Consequências

**Positivas**

- Os cenários C e E e as ações repetidas da p. 34 saem por construção, e não por cuidado de cada tela.
- Web e app chamam as mesmas RPCs e recebem os mesmos códigos de erro.
- Cada efeito tem duas barreiras: a guarda de status e a chave única.
- O reenvio depois de ficar sem internet (P1) é seguro, porque repetir não repete o efeito.
- O Realtime e o `activity_log` só mostram o que foi confirmado.
- O extrato explica cada número, porque nunca muda.

**Negativas e trade-offs**

- As regras de estado ficam em dois lugares: no domínio (TypeScript) e nas RPCs (SQL). O que segura os dois juntos é a lista de cenários, que roda nos dois (S1-04 a S1-06 e S2-01).
- SQL é mais difícil de ler e de testar que TypeScript. As RPCs precisam de revisão cuidadosa e dos testes de integração na CI.
- Mudar uma RPC é uma migração nova (`create or replace function`), e o adaptador precisa acompanhar.
- A fila por criança serializa as ações da mesma criança. Na escala de uma família, isso não aparece.
- O banco decide a hora. Para testar os 10 minutos do Desfazer, o teste de integração recua `approved_at` com a conexão de serviço do banco local.
- Os erros chegam como texto (`error.message`) e precisam de mapeamento no adaptador.

**Pendências**

- S1-02: as RPCs do catálogo, as travas e os códigos de erro. Os gatilhos do extrato e do log entraram no S1-01.
- S1-03: as portas de comando e o mapeamento dos erros, com o conflito.
- S2-01: os [testes de consistência](#testes-de-integração-s2-01) abaixo.
- P1: reenvio sem internet (S2-11) e desfazer adiar ou "Hoje não" (`restore_occurrence`).

### Testes de integração (S2-01)

Rodam contra o Supabase local, com dois responsáveis da família A (Ana e Caio), um da família B e as sessões da Lia e do Theo. As chamadas simultâneas usam `Promise.all` com clientes separados.

| # | Teste | Regra |
| --- | --- | --- |
| C01 | Lia toca duas vezes em Terminei: uma ocorrência e um alerta. Na automática, um crédito | 3 e 4 |
| C02 | Ana e Caio aprovam juntos: um lançamento e um crédito de pontos. O segundo recebe `status_invalido` com `por` e `em` | 2, 3 e 5 |
| C03 | Ana aprova duas vezes com os mesmos dados: o estado atual, sem novo lançamento | 3 |
| C04 | Aprovar e "Revisar juntos" ao mesmo tempo: vale um, e o outro recebe `status_invalido` | 2 e 3 |
| C05 | Lote com um item já aprovado por Caio: os outros são aprovados, e o item volta em `ja_decididas`. Um item de outra família no lote desfaz o lote inteiro | 6 |
| C06 | Duas aprovações em paralelo que completam o 5º dia: um bônus. Duas que passam dos 100 pontos: uma conquista | 4 e 5 |
| C07 | Desfazer duas vezes: um estorno. Com `approved_at` recuado 11 minutos: `acao_nao_permitida`. Com as peças reservadas: `acao_nao_permitida`, e nada muda. Aprovar de novo depois de desfazer: lançamentos novos, com `seq` 2 | 8 |
| C08 | Corrigir para baixo não tira pontos. Corrigir duas vezes para cima soma uma vez | 8 |
| C09 | Pedir a mesma troca duas vezes, em sequência e em paralelo: um pedido | 4 e 8 |
| C10 | Cenário E: duas trocas diferentes em paralelo que somam mais que o saldo disponível. Uma é criada, e a outra recebe `saldo_insuficiente`. O saldo disponível nunca fica negativo | 5 e 8 |
| C11 | Aprovar a mesma troca em paralelo: um débito. Aprovar e recusar ao mesmo tempo: vale um | 2 e 4 |
| C12 | Marcar como realizada duas vezes: um selo por criança da família | 4 e 8 |
| C13 | Lia termina enquanto Ana toca em "Hoje não", em paralelo: vale um, nunca os dois | 5 |
| C14 | Ana e Caio editam a mesma tarefa: a segunda recebe `conflito_de_versao`, com quem e quando | 7 |
| C15 | Lia pede ajuda três vezes: um alerta aberto. Depois de lido, um novo pedido gera outro alerta | 4 |
| C16 | Às 22h de Brasília (01h UTC), `submit_task` grava a data de Brasília | 10 |
| C17 | `update` e `delete` em `piece_ledger` e `activity_log` são recusados, inclusive com a conexão de serviço | 9 |
| C18 | Uma ação recusada (`status_invalido`) não deixa alerta, lançamento nem log | 1 |

### Impacto nas próximas tasks

| Task | O que muda |
| --- | --- |
| [S1-01](../planejamento/sprint-1-nucleo/01-migracao-v2.md) | `updated_by` e `updated_at` em `tasks`. Gatilho que recusa `update` e `delete` em `piece_ledger` e `activity_log`. Gatilhos de `activity_log` nas tabelas de cadastro com escrita direta. Índices para as guardas (`status` e `family_id`) |
| [S1-02](../planejamento/sprint-1-nucleo/02-rls-acesso-e-rpcs.md) | As RPCs do [catálogo](#catálogo-das-rpcs), com a trava da criança, a guarda, as chaves e o `detail` com o conflito. Os nomes seguem os casos de uso: `choose_option` no lugar de `choose_task`; `advance_step`, `pause_task` e `resume_task` no lugar de `update_progress`. Entram `complete_redemption`, `update_task`, `archive_task` e `mark_achievement_seen`. "Hoje" no fuso da família |
| [S1-03](../planejamento/sprint-1-nucleo/03-adaptador-supabase-v2.md) | Portas de comando (`ApprovalCommands`, `ChildActions`, `TaskCommands` e `RedemptionCommands`), implementadas por RPC no Supabase e sem `await` entre ler e gravar no adaptador em memória. `DomainError` com `conflict` |
| [S1-04](../planejamento/sprint-1-nucleo/04-dominio-tarefas-e-ocorrencias.md) | `updateTask` e `archiveTask` com `expectedVersion` e `conflito_de_versao` |
| [S1-05](../planejamento/sprint-1-nucleo/05-dominio-execucao-e-escolhas.md) | Repetição pelo ator: o mesmo ator recebe o estado atual, e outro ator recebe `status_invalido` com o conflito. Hoje, `approveCompletion` devolve a conclusão aprovada para qualquer ator |
| [S1-06](../planejamento/sprint-1-nucleo/06-dominio-gamificacao.md) | Pedido, decisão, Desfazer e correção pelas portas de comando, com o saldo conferido na mesma operação |
| [S2-01](../planejamento/sprint-2-rotina-e-confirmacao/01-testes-de-integracao.md) | Os testes C01 a C18, junto com os P01 a P15 do [ADR-003](./0003-acesso-da-crianca.md#testes-de-integração-s2-01) |
| [S2-04](../planejamento/sprint-2-rotina-e-confirmacao/04-app-area-do-responsavel.md) e [S2-06](../planejamento/sprint-2-rotina-e-confirmacao/06-web-fila-de-confirmacao.md) | Mensagens pelo `conflict` ("Já aprovada por Ana às 18h02") e lote com `ja_decididas` |
| [S2-07](../planejamento/sprint-2-rotina-e-confirmacao/07-web-tarefas.md) | O formulário envia a versão que abriu e trata `conflito_de_versao` |
| [S2-11](../planejamento/sprint-2-rotina-e-confirmacao/11-app-tarefa-guiada-e-foco.md) | O reenvio sem internet (P1) repete a mesma chamada, com a mesma etapa esperada |
| [S3-04](../planejamento/sprint-3-gamificacao-e-preferencias/04-app-loja-de-trocas.md) e [S3-05](../planejamento/sprint-3-gamificacao-e-preferencias/05-web-recompensas-e-trocas.md) | Pedido, cancelamento, decisão e realização pelas RPCs. "Faltam N peças" pelo `saldo_insuficiente` |

## Pontos para a revisão

**Dev 2 (portas do domínio)**

- As portas de comando no lugar de ler e gravar pelos repositórios, e o ator vindo da sessão. No adaptador em memória, o container é criado com o ator.
- A regra de repetição pelo ator (regra 3). Ela muda o `approveCompletion` atual e deixa o G9 da gamificação ("Caio recebe `status_invalido`") igual ao E8 das regras de tarefas.
- `Conflict` dentro do `DomainError`, para a tela montar "por Ana às 18h02" sem outra consulta.
- A lista de cenários como contrato entre o domínio e as RPCs.

**Dev 3 (fluxo no app)**

- A fila do app (S2-04) com a mensagem do conflito e o item que some pelo Realtime.
- A tela da criança quando uma ação dela é recusada porque o responsável agiu antes ("Essa tarefa saiu do seu dia. Nada se perde.").
- O reenvio sem internet (P1), que depende de as chamadas repetirem os mesmos dados.

## Referências

- Briefing: p. 17 (Cenário C), p. 20 (Cenário E), p. 22 (regras claras e consistentes), p. 29 (testes de integração) e p. 34 (ações repetidas e saldo insuficiente).
- Regras: [regras de tarefas, seção 16](../regras-de-tarefas.md#16-ações-repetidas-e-simultâneas), cenários [E4 e E8](../regras-de-tarefas.md#19-cenários-de-teste); [gamificação, seção 14](../gamificacao.md#14-ações-repetidas-conflitos-e-saldo-insuficiente), exemplos [G4, G5, G8 e G9](../gamificacao.md#18-exemplos-numéricos).
- Spike: [A · Sessão da criança](./spikes/a-sessao-da-crianca.md) (guarda de status com duas aprovações simultâneas).
- Código: `packages/domain/src/use-cases/approve-completion.ts`, `use-cases/complete-task.ts`, `use-cases/redemptions.ts`, `use-cases/dates.ts`, `packages/supabase-adapter/src/repositories.ts` e `supabase/migrations/20261128000000_init.sql`.
- Plano: [Decisões](../planejamento/PLANO.md#decisões-adr-resumido) e [Convenções](../planejamento/PLANO.md#convenções-todas-as-sprints) (regra crítica atômica).
