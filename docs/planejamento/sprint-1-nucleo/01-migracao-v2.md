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

## Implementação

Nova migração (`supabase/migrations/20261205000000_v2.sql`), sem alterar a inicial:

1. **Famílias e crianças:**
   - família: `timezone text not null default 'America/Sao_Paulo'` e `alert_settings jsonb` (o que avisar e horário do resumo);
   - criança: `robot_name` e `school_year`, que é opcional.
2. **Tarefas:**
   - versões: `series_id uuid not null` (id da primeira versão), `starts_on date not null` e `ends_on date`. Editar "Daqui para frente" encerra a versão na véspera do corte e cria outra na mesma série, e a versão antiga não muda mais;
   - `version int not null default 1` (trava otimista, ADR-004) e `archived_at`;
   - `duration_minutes smallint` (campo "Minutos" do formulário, de 1 a 120);
   - `choices jsonb` com as 3 opções do "Eu escolho" (título, ícone e dica), no lugar de `choice_group`. `free_order` fica;
   - sem coluna `category`: a categoria do briefing é a habilidade (`skill`);
   - `confirmation_level` continua com `automatica` e `responsavel`. "Enviar foto" (P2) só entra no enum quando for implementado;
   - trocar `on delete cascade` das conclusões por `restrict` (tarefa é arquivada, nunca apagada).
3. **Conclusões → ocorrências:**
   - enum de status com os 6 estados gravados: `a_fazer` (padrão), `em_andamento`, `pausada`, `aguardando`, `em_revisao` e `feita`. O valor `aprovada` vira `feita` (`alter type completion_status rename value 'aprovada' to 'feita'`), porque a confirmação automática não tem aprovação;
   - `step_index`, `elapsed_seconds` (tempo do relógio, guardado ao pausar), `choice smallint` (0 a 2, a opção do "Eu escolho"), `started_at` e `submitted_at`;
   - cópia de `title` (no "Eu escolho", o da opção escolhida), `skill` e `pieces`, feita no primeiro registro;
   - `date` é a data prevista e, com `task_id`, a identidade da ocorrência: manter `unique (task_id, date)`. A ocorrência adiada mantém a `date` prevista;
   - sugestão para a revisão: renomear `task_completions` para `task_occurrences` (e o enum para `occurrence_status`).
4. **Exceções:** `occurrence_exceptions (task_id, date, kind adiada|cancelada|alterada, new_date, changes, reason, created_by)` com `unique (task_id, date)`: uma linha por ocorrência, e adiar de novo atualiza a mesma linha. `date` é a data prevista. Na adiada, a nova data fica só em `new_date`, e as consultas por período juntam as duas. O tipo `alterada` guarda os campos mudados no "Só hoje" (P1).
5. **Escolhas:** a opção do "Eu escolho" fica na ocorrência (`choice`, item 3), então não há tabela `task_choices`. `day_orders (child_id, date, period, task_ids)` com `unique (child_id, date, period)` guarda a ordem livre do dia.
6. **Extrato:** `piece_ledger (child_id, amount, kind tarefa|troca|estorno|ajuste|bonus, ref_id, created_by, created_at)` com `unique (kind, ref_id)`; view `child_balances` (saldo e reservado). O tipo `bonus` só entra se o ADR-002 mantiver o bônus de constância.
7. **Conquistas:** `achievements (child_id, key, earned_at, seen_at)` com `unique (child_id, key)`.
8. **Alertas e histórico:** `alerts (family_id, child_id, kind, ref_id, data, created_at, read_at)` e `activity_log (family_id, actor_guardian_id, actor_child_id, action, entity, entity_id, data, created_at)`.
   - Em `alerts`, `data jsonb` guarda os detalhes do alerta (no pedido de ajuda, a etapa), e `unique (kind, ref_id) where read_at is null` deixa um alerta aberto por ocorrência;
   - nas edições, o `data` do `activity_log` guarda o antes e o depois.
9. **Convites:** `email` do convidado, `code` único (8 caracteres), `expires_at` (48 h) e `revoked_at`.
10. **PIN:** `failed_attempts`, `locked_until` em `child_pins`; `child_sessions (auth_uid, child_id, expires_at)`.
11. **Trocas:** status do ADR-002 (aguardando, combinada, realizada, recusada e cancelada) e `scheduled_for` (dia combinado); `unique (child_id, reward_id) where status = 'aguardando'`; em `rewards`, `family_seal` (a troca realizada vira selo de família).
12. Índices para as consultas de painel, fila e alertas; `family_id` desnormalizado em toda tabela nova.

## Validação

- [ ] `supabase db reset` aplica as duas migrações em banco vazio
- [ ] Enums do banco espelham os tipos do domínio (mesmos valores), sem `adiada`, `cancelada`, `nao_realizada` nem um nível de foto
- [ ] Toda tabela nova tem `family_id`, RLS ligada e índice na chave de consulta
- [ ] As chaves únicas recusam duplicatas: `unique (task_id, date)` em ocorrências e exceções, `unique (child_id, date, period)` em `day_orders` e o alerta aberto por ocorrência

## Cuidados

- Mudou um enum? Mude o tipo do domínio no mesmo PR (convenção do repositório).
- Não apague colunas que o adaptador atual usa antes do S1-03 estar mergeado. O `choice_group` está em `mappers.ts`: crie `choices` agora e remova `choice_group` depois do S1-03.
- Trocar `aprovada` por `feita` mexe no tipo `CompletionStatus`, em `complete-task.ts`, `approve-completion.ts` e `week-board.ts`, nos testes do domínio e no Meu dia da web e do app (`status === "aprovada"`). Combine com o Dev 2 para isso entrar junto com o PR de tipos do S1-04 (D6).
