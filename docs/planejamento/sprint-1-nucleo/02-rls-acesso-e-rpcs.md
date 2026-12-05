# S1-02 — RLS por papel, acesso da criança e RPCs atômicas

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 2.5 dias |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/rls-e-rpcs` |
| **Depende de** | S1-01 |
| **Desbloqueia** | S1-03, S2-01, S2-02, S2-03 |

## Contexto

As políticas atuais dão acesso total a qualquer sessão da família. Com a sessão própria da criança (ADR-003), o banco precisa distinguir os papéis. As regras críticas (aprovar, trocar) viram RPCs atômicas (ADR-004).

## Implementação

1. **Funções de papel:** `current_family_id()` (responsável ou criança), `is_guardian()`, `current_child_id()` (via `child_sessions` válida).
2. **Políticas por papel:** responsável lê e escreve a família; criança lê só os próprios dados (tarefas, ocorrências, extrato, conquistas, experiências ativas, pedidos) e não lê irmãos; escrita da criança só pelas RPCs.
3. **Acesso da criança:** `sign_in_child(child, pin)` (vincula a sessão, conta tentativas, bloqueia por 15 min após 5 erros), `sign_out_child()`, `set_child_pin` só para responsável.
4. **RPCs da criança:** `start_task`, `update_progress`, `request_help`, `submit_task` (aprovação automática quando a tarefa pede), `choose_task`, `reorder_day`, `request_redemption`, `cancel_redemption`.
5. **RPCs do responsável:** `approve_completion(id, autonomy)`, `approve_in_batch(ids, autonomy)`, `review_completion`, `undo_approval` (10 min), `correct_autonomy`, `decide_redemption`, `postpone_occurrence`, `cancel_occurrence`, `create_invite` e `accept_invite(code, name)`.
6. Cada RPC grava no `activity_log` e cria o alerta quando o ADR pede; guarda de status em `update ... where status = ... returning`.
7. Erros com código estável (`P0001` + mensagem com o código do domínio) para o adaptador mapear.

## Validação

- [ ] Sessão de criança não executa nenhuma RPC de responsável (erro de permissão)
- [ ] Duas chamadas simultâneas de `approve_completion` geram 1 lançamento no extrato
- [ ] `request_redemption` repetida devolve o mesmo pedido; saldo disponível nunca fica negativo
- [ ] PIN errado 5 vezes bloqueia por 15 min

## Cuidados

- Funções `security definer` sempre com `set search_path = public` e checagem explícita de papel no começo.
- Teste manual com 2 famílias antes do PR; os testes automáticos entram no S2-01.
- Gatilhos do S1-01 que as RPCs precisam conhecer:
  - `tasks_stamp` soma 1 em `version` e grava `updated_by` e `updated_at` em toda escrita na tarefa. `update_task` e `archive_task` só conferem `where version = $esperada`, sem somar;
  - o histórico dos cadastros vem do gatilho só na escrita direta da API (`current_user = 'authenticated'`). Dentro da RPC, a própria função grava o `activity_log`;
  - a ocorrência copia título, habilidade e peças da tarefa quando a RPC não informa. No "Eu escolho" e no "Só hoje", a RPC informa a cópia;
  - `piece_ledger` e `activity_log` recusam `update` e `delete`. O Desfazer lança um estorno.
