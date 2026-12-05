# Sprint 1 — Núcleo

**Duração:** 9 dias · 05/12 → 13/12 (D6–D14)
**Time:** Dev 1 (Dados, segurança e plataforma) · Dev 2 (Domínio e área dos pais) · Dev 3 (Design System, app e acessibilidade)
**Objetivo:** Construir o que todas as telas usam: banco v2 com RLS por família e por papel, RPCs atômicas, acesso próprio da criança, domínio completo (tarefas, ocorrências, execução, escolhas, gamificação), sessão dos responsáveis na web e os componentes base do Design System. No fim do sprint, o responsável entra na web com e-mail e senha, e as regras dos ADRs estão implementadas e testadas no domínio.

> Voltar para o [PLANO.md](../PLANO.md) · Alocação: [alocacao-do-time.md](../alocacao-do-time.md#sprint-1--núcleo) · Anterior: [Sprint 0](../sprint-0-fundacao/README.md) · Próximo: [Sprint 2](../sprint-2-rotina-e-confirmacao/README.md)

## Ordem de execução

| # | Status | Task | Owner | Duração | Prio | Paralela? | Arquivo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | ⏳ | Migração v2 do banco | Dev 1 | 2 dias | P0 | ✅ D6 | [01-migracao-v2.md](./01-migracao-v2.md) |
| 02 | ⏳ | RLS por papel, acesso da criança e RPCs atômicas | Dev 1 | 2.5 dias | P0 | ⬅ 01 | [02-rls-acesso-e-rpcs.md](./02-rls-acesso-e-rpcs.md) |
| 03 | ⏳ | Adaptador Supabase v2 | Dev 1 | 1.5 dia | P0 | ⬅ 02, 04 | [03-adaptador-supabase-v2.md](./03-adaptador-supabase-v2.md) |
| 04 | ⏳ | Domínio: tarefas, recorrência e ocorrências | Dev 2 | 2 dias | P0 | ✅ D6 | [04-dominio-tarefas-e-ocorrencias.md](./04-dominio-tarefas-e-ocorrencias.md) |
| 05 | ⏳ | Domínio: execução guiada e "Eu escolho" | Dev 2 | 1.5 dia | P0 | ⬅ 04 | [05-dominio-execucao-e-escolhas.md](./05-dominio-execucao-e-escolhas.md) |
| 06 | ⏳ | Domínio: gamificação, extrato e trocas | Dev 2 | 1.5 dia | P0 | ✅ D6 | [06-dominio-gamificacao.md](./06-dominio-gamificacao.md) |
| 07 | ⏳ | Web: sessão e autenticação dos responsáveis | Dev 2 | 1 dia | P0 | ✅ | [07-web-sessao.md](./07-web-sessao.md) |
| 08 | ⏳ | Componentes web base (`@taskbot/ui`) | Dev 3 | 2.5 dias | P0 | adiantada: Sprint 0 (D1–D4) | [08-componentes-web-base.md](./08-componentes-web-base.md) |
| 09 | ⏳ | Navegação, layouts e telas de entrada | Dev 3 | 1.5 dia | P0 | ⬅ 07, 08 | [09-navegacao-e-telas-de-entrada.md](./09-navegacao-e-telas-de-entrada.md) |
| 10 | ⏳ | Componentes nativos base, formulários e feedback, fontes no app | Dev 3 | 2 dias | P0 | ✅ | [10-componentes-nativos-base.md](./10-componentes-nativos-base.md) |
| S2-09 | ⏳ | Componentes de rotina (web e nativo), adiantada do Sprint 2 | Dev 3 | 1.5 dia | P0 | ⬅ 08, 10 | [09-componentes-de-rotina.md](../sprint-2-rotina-e-confirmacao/09-componentes-de-rotina.md) |

## Dependências

```
D6: Dev 2 abre PR só com entidades e portas novas ─┐
01 (migração) ──→ 02 (RLS e RPCs) ─────────────────┴──→ 03 (adaptador)
04 (tarefas) ──→ 05 (execução e escolhas)
06 (gamificação) ──→ 03 (porta de aprovação atômica)
07 (sessão web) ──→ 09 (telas de entrada)
08 (componentes web, feitos no Sprint 0) ──→ 09
08 e 10 (nativos) ──→ S2-09 (componentes de rotina, adiantados)
```

## Gate — D14 (13/12)

- [ ] `supabase db reset` aplica a migração v2 sem erro; RLS ligada em todas as tabelas
- [ ] Testes do domínio cobrem cada transição do ADR-001 e cada exemplo numérico do ADR-002 (cobertura ≥ 90%)
- [ ] Responsável cria conta, entra, cria a família e sai, na web, contra o Supabase local
- [ ] Componentes base e de rotina (S2-09) no Storybook, com estados e modos, sem violações sérias no axe
- [ ] Smoke em dupla: um dev testa a entrega do outro

## Critério de aceite do sprint

- [ ] Nenhum caso de uso usa `new Date()` direto: tudo passa pelo `Clock` no fuso da família
- [ ] Aprovação, lote e troca só acontecem por RPC (nenhum ler-modificar-gravar de saldo)
- [ ] Os 3 arquivos de porta (ports, in-memory, supabase-adapter) estão em sincronia
- [ ] Gate aprovado
