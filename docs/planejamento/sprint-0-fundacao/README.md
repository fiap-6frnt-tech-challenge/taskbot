# Sprint 0 — Fundação

**Duração:** 5 dias · 30/11 → 04/12 (D1–D5)
**Time:** Dev 1 (Dados, segurança e plataforma) · Dev 2 (Domínio e área dos pais) · Dev 3 (Design System, app e acessibilidade)
**Objetivo:** Registrar nos ADRs as decisões que o briefing manda documentar (regras de tarefas, gamificação, acesso da criança e consistência), subir o Supabase gratuito e derrubar os riscos técnicos com spikes. No fim do sprint, o time tem schema, regras e telas definidos para construir as 5 semanas seguintes.

**Telas:** o Figma ficou completo em 28/11, com 23 telas em 4 formatos e o mapa de navegação. O [inventário](../../telas.md) diz a prioridade e a task de cada tela. Os ADRs confirmam as [propostas](../PLANO.md#o-que-o-figma-completo-acrescenta) para o que as telas novas acrescentam.

**Já decidido (28/11):** acesso da criança por login anônimo + PIN, desfazer aprovação por até 10 minutos e uma peça do robô por habilidade com 4 estágios. Os ADRs registram essas decisões com status **aceito** e detalham limites e números.

> Voltar para o [PLANO.md](../PLANO.md) · Alocação: [alocacao-do-time.md](../alocacao-do-time.md#sprint-0--fundação) · Próximo: [Sprint 1](../sprint-1-nucleo/README.md)

## Pré-requisitos

- [ ] Todos com acesso de escrita ao repositório e ao Figma
- [ ] Node 22 e `corepack enable` (pnpm 10.28 pelo `packageManager`)
- [ ] Docker instalado (Supabase local)
- [ ] Todos leram o [PLANO.md](../PLANO.md)

## Ordem de execução

| # | Status | Task | Owner | Duração | Prio | Paralela? | Arquivo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | ✅ | Tokens alinhados ao Figma e testes de contraste | Dev 3 | 1 dia | P0 | feita em 28/11 | [01-tokens-do-figma.md](./01-tokens-do-figma.md) |
| 02 | ✅ | Storybook inicial | Dev 3 | 1 dia | P0 | feita em 28/11 | [02-storybook-inicial.md](./02-storybook-inicial.md) |
| 03 | ⏳ | Board, fluxo de Git e templates | Dev 1 | 0.5 dia | P0 | ✅ D1 | [03-board-e-fluxo-de-git.md](./03-board-e-fluxo-de-git.md) |
| 04 | ⏳ | Supabase gratuito e ambiente local | Dev 1 | 1 dia | P0 | ✅ D1 | [04-supabase-gratuito.md](./04-supabase-gratuito.md) |
| 05 | ⏳ | ADR-001 · Regras de tarefas | Dev 2 | 1.5 dia | P0 | ✅ D1 | [05-adr-regras-de-tarefas.md](./05-adr-regras-de-tarefas.md) |
| 06 | ⏳ | ADR-002 · Gamificação | Dev 2 | 1 dia | P0 | ⬅ 05 | [06-adr-gamificacao.md](./06-adr-gamificacao.md) |
| 07 | ⏳ | ADR-003 e ADR-004 · Acesso da criança e consistência | Dev 1 | 1 dia | P0 | ⬅ 08 (A) | [07-adr-acesso-e-consistencia.md](./07-adr-acesso-e-consistencia.md) |
| 08 | ⏳ | Spikes de risco (um por dev) | Todos | 0.5 dia cada | P0 | ✅ D2–D3 | [08-spikes.md](./08-spikes.md) |
| 09 | ✅ | Inventário de telas e navegação | Dev 3 | 1 dia | P0 | feita em 28/11 | [09-inventario-de-telas.md](./09-inventario-de-telas.md) |

## Dependências

```
01 ✅ ──→ 02 ✅
09 ✅ (telas) ──→ propostas do Figma nos ADRs 05, 06 e 07
05 (regras) ──→ 06 (gamificação)
08 Spike A ──→ 07 (acesso e consistência)
05, 06, 07 ──→ Sprint 1 (migração v2 e domínio)
todas ──→ gate
```

## Gate — D5 (04/12)

- [ ] ADR-001 a ADR-004 aceitos pelo time (cada um revisado por outro dev)
- [ ] Spikes A, B e C com resultado registrado e plano B, quando preciso
- [ ] Supabase de demonstração no ar e `supabase start` funcionando para os 3
- [ ] Inventário de telas revisado pelo time e propostas do Figma completo decididas nos ADRs
- [ ] Board com todas as tasks do plano

## Critério de aceite do sprint

- [ ] `docs/adr/0001` a `0004` no repositório, com diagramas (estados e acesso)
- [ ] Rascunhos de `docs/regras-de-tarefas.md` e `docs/gamificacao.md`
- [ ] `.env.example` atualizado com as variáveis do Supabase e instruções
- [ ] Gate aprovado
