# S1-01 — Migração v2 do banco

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/migracao-v2` |
| **Depende de** | S0-03, S0-04, S0-05 |
| **Desbloqueia** | S1-02, S1-03 |

## Contexto

A migração inicial (`supabase/migrations/20261128000000_init.sql`) não sustenta as regras dos ADRs: a exclusão de tarefa apaga o histórico (`on delete cascade`), não há extrato, alertas, log de atividades, conquistas nem exceções de ocorrência, e o convite não tem código nem validade.

O [ADR-001](../../adr/0001-regras-de-tarefas.md) define o que esta migração grava para tarefas, versões, ocorrências e exceções. As situações "adiada", "cancelada" e "não realizada" são calculadas na leitura: não viram coluna, valor de enum nem job agendado.

O [ADR-002](../../adr/0002-gamificacao.md) define o extrato, os pontos de evolução, as conquistas e as trocas. O saldo de peças é a soma do extrato, e os pontos de cada habilidade são a soma dos pontos creditados nas ocorrências. Por isso, `children.pieces` e `children.skill_xp` deixam de ser a fonte dos números.

## Implementação

Nova migração em dois arquivos, sem alterar a inicial: `supabase/migrations/20261205000000_v2_enums.sql`, só com os valores dos enums, e `20261205000001_v2.sql`, com o resto. Os valores ficam num arquivo próprio porque o Postgres não deixa usar, na mesma transação, um valor criado por `add value` (o padrão `a_fazer`, por exemplo), e o Supabase CLI aplica cada arquivo numa transação.

1. **Famílias e crianças:**
   - família: `timezone text not null default 'America/Sao_Paulo'` e `alert_settings jsonb` (o que avisar e horário do resumo);
   - criança: `robot_name` e `school_year`, que é opcional.
2. **Tarefas:**
   - versões: `series_id uuid not null` (id da primeira versão), `starts_on date not null` e `ends_on date`. Editar "Daqui para frente" encerra a versão na véspera do corte e cria outra na mesma série, e a versão antiga não muda mais;
   - `version int not null default 1` (trava otimista, ADR-004) e `archived_at`;
   - `duration_minutes smallint` (campo "Minutos" do formulário, de 1 a 120);
   - `pieces` com `check (pieces between 1 and 10)` (ADR-002);
   - `choices jsonb` com as 3 opções do "Eu escolho" (título, ícone e dica), no lugar de `choice_group`. `free_order` fica;
   - sem coluna `category`: a categoria do briefing é a habilidade (`skill`);
   - `confirmation_level` continua com `automatica` e `responsavel`. "Enviar foto" (P2) só entra no enum quando for implementado;
   - trocar `on delete cascade` das conclusões por `restrict` (tarefa é arquivada, nunca apagada).
3. **Conclusões → ocorrências:**
   - enum de status com os 6 estados gravados: `a_fazer` (padrão), `em_andamento`, `pausada`, `aguardando`, `em_revisao` e `feita`. O valor `aprovada` vira `feita` (`alter type completion_status rename value 'aprovada' to 'feita'`), porque a confirmação automática não tem aprovação;
   - `step_index`, `elapsed_seconds` (tempo do relógio, guardado ao pausar), `choice smallint` (0 a 2, a opção do "Eu escolho"), `started_at` e `submitted_at`;
   - cópia de `title` (no "Eu escolho", o da opção escolhida), `skill` e `pieces`, feita no primeiro registro;
   - `xp smallint not null default 0`: os pontos de evolução creditados (25, 12 ou 6). Fica 0 até Feito, volta a 0 no Desfazer e, na correção de autonomia, guarda o maior valor já creditado;
   - `approval_seq int not null default 0`: quantas vezes a ocorrência foi aprovada. Entra na chave do extrato, para que aprovar de novo depois de um Desfazer gere lançamentos novos;
   - `date` é a data prevista e, com `task_id`, a identidade da ocorrência: manter `unique (task_id, date)`. A ocorrência adiada mantém a `date` prevista;
   - sugestão para a revisão: renomear `task_completions` para `task_occurrences` (e o enum para `occurrence_status`).
4. **Exceções:** `occurrence_exceptions (task_id, date, kind adiada|cancelada|alterada, new_date, changes, reason, created_by)` com `unique (task_id, date)`: uma linha por ocorrência, e adiar de novo atualiza a mesma linha. `date` é a data prevista. Na adiada, a nova data fica só em `new_date`, e as consultas por período juntam as duas. O tipo `alterada` guarda os campos mudados no "Só hoje" (P1).
5. **Escolhas:** a opção do "Eu escolho" fica na ocorrência (`choice`, item 3), então não há tabela `task_choices`. `day_orders (child_id, date, period, task_ids)` com `unique (child_id, date, period)` guarda a ordem livre do dia.
6. **Extrato e pontos:**
   - `piece_ledger (child_id, amount, kind tarefa|bonus|troca|estorno, ref_id, seq, created_by, created_at)`, com `check (amount <> 0)` e `unique (kind, ref_id, seq)`. Não há `ajuste`: nenhuma regra usa, e ele abriria um jeito de tirar peças à mão;
   - `ref_id text` aponta para a ocorrência (`tarefa` e seu estorno), para o pedido (`troca` e seu estorno) ou, no bônus, para `<child_id>:<segunda-feira da semana>`. `seq` é o `approval_seq` da ocorrência; no bônus, conta quantas vezes o bônus da semana foi dado, porque ele pode sair num Desfazer e voltar; na troca, é sempre 1. `created_by` vazio quer dizer TaskBot (confirmação automática ou bônus);
   - view `child_balances (child_id, pieces, reserved, available)`: `pieces` é a soma do extrato, `reserved` a soma dos pedidos aguardando, e `available = pieces − reserved`;
   - pontos por habilidade: view `child_skill_xp (child_id, skill, xp)` com a soma de `xp` das ocorrências `feita`, ou uma coluna atualizada pela mesma RPC. Escolha uma das duas e mantenha uma fonte só.
7. **Conquistas:** `achievements (child_id, key text, earned_at, seen_at)` com `unique (child_id, key)`.
   - As chaves são as do ADR-002: `nivel:<habilidade>:<2, 3 ou 4>`, `rara:<peça>` e `selo:<id da experiência>`, além de `selo:familia_em_equipe` (P1);
   - o selo de família é gravado para cada criança da família, e cada uma celebra uma vez;
   - nenhuma política de `delete`: conquista não se perde.
8. **Alertas e histórico:** `alerts (family_id, child_id, kind, ref_id, data, created_at, read_at)` e `activity_log (family_id, actor_guardian_id, actor_child_id, action, entity, entity_id, data, created_at)`.
   - Em `alerts`, `data jsonb` guarda os detalhes do alerta (no pedido de ajuda, a etapa), e `unique (kind, ref_id) where read_at is null` deixa um alerta aberto por ocorrência;
   - nas edições, o `data` do `activity_log` guarda o antes e o depois.
9. **Convites:** `email` do convidado, `code` único (8 caracteres), `expires_at` (48 h) e `revoked_at`.
10. **PIN:** `failed_attempts`, `locked_until` em `child_pins`; `child_sessions (auth_uid, child_id, expires_at)`.
11. **Trocas e experiências:**
    - `redemption_status` com os estados do ADR-002: renomear `pendente` para `aguardando`, `aprovado` para `combinada` e `recusado` para `recusada` (`alter type ... rename value`) e acrescentar `realizada` e `cancelada` (`add value`). O padrão passa a ser `aguardando`;
    - em `redemptions`: `scheduled_for date` (o dia combinado, opcional), `completed_at` e `cancelled_at`. `cost` continua sendo a cópia do custo no pedido;
    - `unique (child_id, reward_id) where status = 'aguardando'`: um pedido aguardando por criança e experiência;
    - em `rewards`: `family_seal boolean not null default false` ("vira selo de família"), `archived_at` (no lugar de `active`) e `check (cost between 1 and 500)`.
12. Índices para as consultas de painel, fila e alertas; `family_id` desnormalizado em toda tabela nova.

## Validação

- [ ] `supabase db reset` aplica as migrações em banco vazio
- [ ] `supabase test db` passa: `supabase/tests/migracao-v2.test.sql` confere os itens abaixo
- [ ] Enums do banco espelham os tipos do domínio (mesmos valores), sem `adiada`, `cancelada`, `nao_realizada` nem um nível de foto
- [ ] Toda tabela nova tem `family_id`, RLS ligada e índice na chave de consulta
- [ ] As chaves únicas recusam duplicatas: `unique (task_id, date)` em ocorrências e exceções, `unique (child_id, date, period)` em `day_orders` e o alerta aberto por ocorrência
- [ ] O extrato recusa o mesmo lançamento duas vezes, mas aceita a reaprovação com `seq` novo; `unique (child_id, key)` recusa a mesma conquista; o segundo pedido aguardando da mesma experiência é recusado
- [ ] `child_balances` bate com a soma do extrato, e `available` desconta os pedidos aguardando
- [ ] `redemption_status` tem os 5 estados do ADR-002, e `piece_ledger.kind` não tem `ajuste`

## Cuidados

- Mudou um enum? Mude o tipo do domínio no mesmo PR (convenção do repositório).
- Não apague colunas que o adaptador atual usa antes do S1-03 estar mergeado. O `choice_group` está em `mappers.ts`: crie `choices` agora e remova `choice_group` depois do S1-03.
- Trocar `aprovada` por `feita` mexe no tipo `CompletionStatus`, em `complete-task.ts`, `approve-completion.ts` e `week-board.ts`, nos testes do domínio e no Meu dia da web e do app (`status === "aprovada"`). Combine com o Dev 2 para isso entrar junto com o PR de tipos do S1-04 (D6).
- Renomear os estados da troca mexe em `RedemptionStatus` (`entities/reward.ts`), em `use-cases/redemptions.ts` e no teste da loja. Entra junto com o S1-06.
- O Postgres não deixa usar um valor de enum criado por `add value` na mesma transação. Os renomes podem ser usados na hora. Por isso os valores novos ficam no arquivo `_v2_enums`, aplicado antes do resto.
- `children.pieces`, `children.skill_xp` e `rewards.active` continuam no banco até o S1-03 trocar o adaptador (`mappers.ts` lê e grava os três). Remova depois, junto com `choice_group`. O saldo inicial das fixtures e dos dados de demonstração entra como lançamentos de tarefas passadas, não como `ajuste`.
