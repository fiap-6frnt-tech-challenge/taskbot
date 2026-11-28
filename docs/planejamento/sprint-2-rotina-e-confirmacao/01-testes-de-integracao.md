# S2-01 — Testes de integração com Supabase local

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/testes-de-integracao` |
| **Depende de** | S1-03 |
| **Desbloqueia** | S3-03, S4-03 |

## Contexto

O briefing pede testes de integração de persistência, permissões, isolamento entre famílias e consistência de ações repetidas (p. 29). Hoje só há testes unitários com o adaptador em memória.

## Implementação

1. `packages/supabase-adapter/test/` com Vitest contra o Supabase local (`supabase start`); usuários de teste criados no `beforeAll` com clientes separados (responsável A, responsável B, criança de A).
2. Casos:
   - **Isolamento:** responsável B não lê nem altera dados da família A (todas as tabelas);
   - **Papel:** criança não aprova, não edita tarefa, não altera saldo e não lê irmão;
   - **Repetição:** aprovar 2 vezes, enviar 2 vezes, pedir a mesma troca 2 vezes → 1 efeito;
   - **Concorrência:** `Promise.all` com 2 aprovações e com 2 trocas que excedem o saldo;
   - **Persistência:** fluxo completo com o adaptador real (criar, concluir, aprovar, extrato);
   - **PIN:** bloqueio após 5 erros.
3. Job `integracao` na CI: `supabase/setup-cli`, `supabase start`, `db reset`, testes; roda em todo PR.

## Validação

- [ ] Job verde na CI em menos de 6 minutos
- [ ] Quebrar uma política de propósito faz o job falhar (prova de que o teste funciona)

## Cuidados

- Banco limpo por arquivo de teste (`db reset` no job ou limpeza por família no `afterAll`).
