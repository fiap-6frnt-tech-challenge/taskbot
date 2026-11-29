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

## Implementação

Nova migração (`supabase/migrations/20261205000000_v2.sql`), sem alterar a inicial:

1. **Famílias e crianças:**
   - família: `timezone text not null default 'America/Sao_Paulo'` e `alert_settings jsonb` (o que avisar e horário do resumo);
   - criança: `robot_name` e `school_year`, que é opcional.
2. **Tarefas:** `version int`, `archived_at`, `category`; trocar `on delete cascade` das conclusões por `restrict` (tarefa é arquivada).
3. **Conclusões → ocorrências:** ampliar o enum de status (`em_andamento`, `pausada`, `aguardando`, `em_revisao`, `aprovada`), `step_index`, `started_at`, `submitted_at`, cópia de `title`, `skill`, `pieces`; manter `unique (task_id, date)`.
4. **Exceções:** `occurrence_exceptions (task_id, date, kind adiada|cancelada|alterada, new_date, changes, reason, created_by)`. O tipo `alterada` guarda os campos mudados no "Só hoje" (P1).
5. **Escolhas:** `task_choices (child_id, date, choice_group, task_id)` com `unique (child_id, date, choice_group)`; `day_orders (child_id, date, period, task_ids)`.
6. **Extrato:** `piece_ledger (child_id, amount, kind tarefa|troca|estorno|ajuste|bonus, ref_id, created_by, created_at)` com `unique (kind, ref_id)`; view `child_balances` (saldo e reservado). O tipo `bonus` só entra se o ADR-002 mantiver o bônus de constância.
7. **Conquistas:** `achievements (child_id, key, earned_at, seen_at)` com `unique (child_id, key)`.
8. **Alertas e histórico:** `alerts (family_id, child_id, kind, ref_id, created_at, read_at)` e `activity_log (family_id, actor_guardian_id, actor_child_id, action, entity, entity_id, data, created_at)`. Nas edições, `data` guarda o antes e o depois.
9. **Convites:** `email` do convidado, `code` único (8 caracteres), `expires_at` (48 h) e `revoked_at`.
10. **PIN:** `failed_attempts`, `locked_until` em `child_pins`; `child_sessions (auth_uid, child_id, expires_at)`.
11. **Trocas:** status do ADR-002 (aguardando, combinada, realizada, recusada e cancelada) e `scheduled_for` (dia combinado); `unique (child_id, reward_id) where status = 'aguardando'`; em `rewards`, `family_seal` (a troca realizada vira selo de família).
12. Índices para as consultas de painel, fila e alertas; `family_id` desnormalizado em toda tabela nova.

## Validação

- [ ] `supabase db reset` aplica as duas migrações em banco vazio
- [ ] Enums do banco espelham os tipos do domínio (mesmos valores)
- [ ] Toda tabela nova tem `family_id`, RLS ligada e índice na chave de consulta

## Cuidados

- Mudou um enum? Mude o tipo do domínio no mesmo PR (convenção do repositório).
- Não apague colunas que o adaptador atual usa antes do S1-03 estar mergeado.
