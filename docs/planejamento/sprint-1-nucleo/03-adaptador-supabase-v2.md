# S1-03 — Adaptador Supabase v2

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/adaptador-v2` |
| **Depende de** | S1-02, S1-04 a S1-06 (portas) |
| **Desbloqueia** | S2-01, S2-03, S2-05, S2-06 |

## Contexto

`packages/supabase-adapter/src/repositories.ts` implementa as portas atuais com `upsert` direto nas tabelas. Com as RPCs e as portas novas do domínio, o adaptador passa a chamar as RPCs para tudo o que é atômico.

## Implementação

1. Implementar as portas novas (ocorrências, exceções, escolhas, extrato, conquistas, alertas, histórico, convites, sessão da criança) e a porta de aprovação atômica.
2. `mappers.ts`: status novos, cópias da ocorrência, extrato e alertas.
3. Mapear erros do Postgres para `DomainError` com os códigos do domínio (`nao_encontrado`, `saldo_insuficiente`, `status_invalido`, `fora_da_familia`, `conflito_de_versao`, `acao_nao_permitida`, `convite_invalido`, `pin_bloqueado`).
4. Manter o adaptador em memória (`@taskbot/domain/testing`) com o mesmo comportamento, inclusive a atomicidade.
5. Remover o broadcast público do `GuardianNotifier` (os alertas passam a ser gravados pelas RPCs; o tempo real entra no S2-02).

## Validação

- [ ] `pnpm typecheck` verde; os dois adaptadores satisfazem todas as interfaces `*Deps`
- [ ] Os testes do domínio rodam iguais com o adaptador em memória
- [ ] Teste rápido contra o Supabase local: concluir → aprovar → saldo atualizado

## Cuidados

- Lembre dos 3 arquivos quando uma porta mudar: `ports/index.ts`, `testing/in-memory.ts` e `repositories.ts`.
