# S4-01 — E2E com Playwright

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/e2e` |
| **Depende de** | S2-13, S3-08 |
| **Desbloqueia** | S4-03 |

## Contexto

O briefing pede pelo menos um fluxo principal automatizado: criar atividade, executar, confirmar quando exigido e verificar o resultado (p. 29).

## Implementação

1. Partir do esqueleto do S2-13: Playwright, `@axe-core/playwright` e o job `e2e` com Supabase local já rodam na CI.
2. **Jornada principal:**
   - responsável cria criança e tarefa com confirmação;
   - a criança executa a tarefa na área da criança da web (S3-08);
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
