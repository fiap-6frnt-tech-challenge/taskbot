# S4-01 — E2E com Playwright

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/e2e` |
| **Depende de** | S3-02, S3-08 (ou o passo da criança por RPC) |
| **Desbloqueia** | S4-03 |

## Contexto

O briefing pede pelo menos um fluxo principal automatizado: criar atividade, executar, confirmar quando exigido e verificar o resultado (p. 29).

## Implementação

1. Pasta `apps/web/e2e` com Playwright e `@axe-core/playwright`; Supabase local com as migrações e um responsável de teste criado no setup.
2. **Jornada principal:**
   - responsável cria criança e tarefa com confirmação;
   - a criança executa a tarefa (área web mínima ou RPC);
   - o responsável aprova "fez sozinho";
   - peças e evolução conferidas no painel e no extrato.
3. **Exceções:**
   - aprovação repetida (1 crédito);
   - troca com saldo insuficiente (sem débito);
   - criança não acessa a área dos pais;
   - tarefa não realizada no fim do dia (relógio controlado).
4. **Acessibilidade:** axe nas telas principais (entrar, painel, fila, tarefas, preferências), falhando com violação séria ou crítica.
5. Relatório HTML do Playwright como artefato da CI.

## Validação

- [ ] Roda 3 vezes seguidas sem falha intermitente
- [ ] Menos de 5 minutos na CI
