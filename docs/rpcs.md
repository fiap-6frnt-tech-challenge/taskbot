# RPCs do Supabase

Referência das funções que o adaptador v2 (S1-03) chama com `supabase.rpc(nome, argumentos)`. As regras estão no [ADR-003](./adr/0003-acesso-da-crianca.md) (papéis e PIN) e no [ADR-004](./adr/0004-consistencia.md) (guardas, travas e chaves únicas). As RPCs estão nas migrações `20261206000000_rls_e_rpcs.sql`, `20261207000001_adapter_v2.sql` e `20261209000000_edicao_so_hoje.sql`, e os testes em `supabase/tests/rls-e-rpcs.test.sql`.

## Como responder a uma RPC

- **Sucesso:** a linha da tabela, em JSON, com os nomes do banco (`step_index`, `approval_seq`...).
- **Erro:** `error.message` traz o código e `error.details` traz um JSON (pode vir `{}`).

| Código | Quando | `details` |
| --- | --- | --- |
| `so_responsavel`, `so_crianca`, `sem_sessao`, `sessao_nao_anonima` | Papel errado. No domínio, viram `sem_permissao` | — |
| `nao_encontrado` | O id não existe, ou é de outra criança da família | — |
| `fora_da_familia` | O id é de outra família | — |
| `status_invalido` | O item já saiu do estado esperado, por outra pessoa ou por outra ação | `por` (nome, ou `TaskBot`), `em`, `estado` |
| `conflito_de_versao` | A tarefa mudou depois que o formulário abriu | `por`, `em`, `versao` |
| `acao_nao_permitida` | Regra de data, etapa ou prazo | `motivo` |
| `saldo_insuficiente` | O saldo disponível não cobre o custo | `faltam`, `disponivel` |
| `dados_invalidos` | Campo inválido | `campos` (lista com os nomes do banco) |
| `convite_invalido` | Convite que não vale mais | `motivo`: `vencido`, `usado`, `revogado` ou `outro_email` |

Os motivos de `acao_nao_permitida`:

| Motivo | Quando |
| --- | --- |
| `fora_do_dia` | A ocorrência não é de hoje, foi adiada ou cancelada ("Essa tarefa saiu do seu dia") |
| `etapas_pendentes` | Terminei antes da última etapa |
| `escolha_pendente` | Começar ou terminar o "Eu escolho" sem escolher |
| `sem_opcoes` | Escolher numa tarefa sem opções |
| `ultima_etapa` | "Fiz este passo" na última etapa: ali é Terminei |
| `dia_passou` | Revisar, adiar ou cancelar um dia que já passou |
| `data_invalida` | Adiar para a data prevista, para antes dela ou para antes de hoje |
| `ja_acontece` | Adiar para um dia em que a tarefa já acontece |
| `prazo` | Desfazer depois de 10 minutos |
| `confirmacao_automatica` | Desfazer uma conclusão automática |
| `pecas_reservadas` | Desfazer com as peças reservadas num pedido |
| `versao_encerrada` | Editar ou arquivar uma versão antiga da tarefa |
| `crianca_ja_mexeu` | "Só hoje" depois que a criança mexeu na ocorrência de hoje |
| `ja_tem_familia` | Criar família ou aceitar convite com quem já é responsável |
| `usado` | Revogar um convite já aceito |

**Repetir não repete o efeito.** A mesma ação, pelo mesmo ator e com os mesmos dados, devolve o estado atual. Assim, o toque duplo e o reenvio sem internet são seguros.

## Criança

A sessão é anônima e vinculada ao perfil por `sign_in_child`. A ocorrência é identificada pela tarefa e pela data prevista (`task`, `day`). Na ocorrência adiada, `day` continua sendo a data prevista.

| RPC | Devolve | Notas |
| --- | --- | --- |
| `sign_in_child(child, pin)` | `{ ok: true, child_id, expira_em }` ou `{ ok: false, motivo, tentativas_restantes \| bloqueado_ate }` | O PIN errado não lança erro: o contador precisa ser gravado. Motivos: `pin_incorreto` e `bloqueado` |
| `sign_out_child()` | — | A sessão anônima volta a não ler nada |
| `choose_option(task, day, option)` | `task_completions` | `option` de 0 a 2. Só em A fazer |
| `start_task(task, day)` | `task_completions` | A fazer → Em andamento, na etapa 0 |
| `advance_step(occurrence, expected_step)` | `task_completions` | `expected_step` é a etapa que a criança vê. Se ela já avançou, nada muda |
| `pause_task(occurrence, elapsed)` | `task_completions` | `elapsed` em segundos |
| `resume_task(occurrence)` | `task_completions` | Pausada ou Em revisão → Em andamento |
| `request_help(task?, day?, step?)` | `task_completions`, ou `null` no pedido geral | Sem `task`, o pedido é geral. Um alerta aberto por ocorrência |
| `request_help_with_elapsed(task?, day?, step?, elapsed?)` | `task_completions`, ou `null` no pedido geral | Pedido de ajuda e tempo decorrido são gravados juntos. O adaptador usa esta função. |
| `submit_task(task, day)` | `task_completions` | "Responsável confirma": Aguardando. "Automática": Feito, com o crédito |
| `reorder_day(day, day_part, task_order)` | `day_orders` | Só hoje e só tarefas com ordem livre do período |
| `request_redemption(reward)` | `redemptions` | Reserva o custo. Pedir de novo devolve o mesmo pedido |
| `cancel_redemption(redemption)` | `redemptions` | Aguardando → Cancelada |
| `mark_achievement_seen(keys)` | `achievements[]` | Devolve só as que ainda não tinham sido vistas |

A etapa começa em 0, e a última é `etapas − 1`. Terminei vale em Em andamento na última etapa, ou em A fazer numa tarefa sem etapas. A ocorrência Em andamento que virou o dia ainda aceita `advance_step` e `submit_task`.

## Responsável

| RPC | Devolve | Notas |
| --- | --- | --- |
| `approve_completion(occurrence, level)` | `task_completions` | `level` é a autonomia. Credita peças, pontos, bônus e conquistas |
| `approve_in_batch(occurrences, level)` | `{ aprovadas: task_completions[], ja_decididas: { id, por, em, estado }[] }` | Onde a criança pediu ajuda, entra `com_ajuda`. Um item de outra família desfaz o lote inteiro |
| `review_completion(occurrence)` | `task_completions` | Só no dia da ocorrência |
| `undo_approval(occurrence)` | `task_completions` | Até 10 minutos. Estorno da tarefa e, se a semana cair para 4 dias, do bônus |
| `correct_autonomy(occurrence, level)` | `task_completions` | Os pontos ficam no maior valor já creditado |
| `postpone_occurrence(task, day, new_day)` | `occurrence_exceptions` | Adiar de novo vale a última data |
| `cancel_occurrence(task, day)` | `occurrence_exceptions` | "Hoje não" |
| `save_exception_if_absent(task, day, new_day?)` | boolean | Insere o cancelamento ou adiamento somente se não houver exceção para a data. |
| `save_today_exception_if_absent(task, day, expected_version, changes)` | boolean | Insere a edição "Só hoje" se a versão estiver atual e ainda não houver ocorrência ou exceção. |
| `restore_occurrence(task, day)` | — | Restaura uma ocorrência cancelada ou adiada, com validação e histórico. |
| `update_task(task, expected_version, changes, apply_to)` | `tasks` (a versão vigente) | `changes` leva as colunas que mudam, com os nomes do banco: `title`, `icon`, `skill`, `steps`, `recurrence`, `period`, `time`, `duration_minutes`, `confirmation`, `pieces`, `free_order`, `child_id` e `choices`. `apply_to`: `daqui_para_frente` (padrão) ou `so_hoje`, que aceita só `title`, `icon`, `period`, `time`, `duration_minutes`, `steps` e `pieces` |
| `archive_task(task, expected_version)` | `tasks` | O mesmo corte da edição |
| `decide_redemption(redemption, approve, scheduled?)` | `redemptions` | Aprovar debita o custo. `scheduled` é o dia combinado (opcional) |
| `complete_redemption(redemption)` | `redemptions` | Dá o selo a cada criança da família, se a experiência vira selo |
| `set_child_pin(child, pin)` | — | 4 dígitos. Zera o contador e o bloqueio |
| `create_family(family_name, guardian_name)` | id da família | Logo depois do `signUp` |
| `create_invite(invite_email)` | `guardian_invites` | O código está em `code` |
| `revoke_invite(invite)` | `guardian_invites` | — |
| `accept_invite(invite_code, guardian_name)` | id da família | O código não diferencia maiúsculas |

## Escrita direta (com a RLS do responsável)

Os cadastros simples continuam com `insert` e `update` pela API, e um gatilho grava o histórico:

- **Tarefa:** só a criação. A primeira versão nasce por `insert`; editar e arquivar passam pelas RPCs. O banco recusa a tarefa com campos inválidos (`dados_invalidos`).
- **Criança:** criar e editar nome, data de nascimento, interface, preferências, nome e cor do robô e ano escolar.
- **Família:** nome, fuso e preferências de alerta.
- **Responsável:** o próprio nome.
- **Experiência:** criar, editar e arquivar (`archived_at`).
- **Agenda escolar:** criar, editar e apagar.
- **Alerta:** marcar como lido (`read_at`).

O saldo vem de `child_balances` (`pieces`, `reserved` e `available`), e os pontos, de `child_skill_xp`.
