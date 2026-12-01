# Sprint 0 — Fundação

**Duração:** 5 dias · 30/11 → 04/12 (D1–D5)
**Time:** Dev 1 (Dados, segurança e plataforma) · Dev 2 (Domínio e área dos pais) · Dev 3 (Design System, app e acessibilidade)
**Objetivo:** Registrar nos ADRs as decisões que o briefing manda documentar (regras de tarefas, gamificação, acesso da criança e consistência), subir o Supabase gratuito, derrubar os riscos técnicos com spikes e organizar os apps em módulos por funcionalidade. O Dev 3 também adianta os componentes web base do Sprint 1. No fim do sprint, o time tem schema, regras e telas definidos para construir as 5 semanas seguintes.

**Já pronto (28/11):**

- tokens alinhados ao Figma e testados;
- Storybook com os fundamentos;
- Figma completo, com 23 telas em 4 formatos e o mapa de navegação.

O [inventário](../../telas.md) diz a prioridade e a task de cada tela. Os ADRs confirmam as [propostas](../PLANO.md#o-que-o-figma-completo-acrescenta) para o que as telas novas acrescentam.

**Já decidido (28/11):** acesso da criança por login anônimo + PIN, desfazer aprovação por até 10 minutos e uma peça do robô por habilidade com 4 estágios. Os ADRs registram essas decisões com status **aceito** e detalham limites e números.

> Voltar para o [PLANO.md](../PLANO.md) · Alocação: [alocacao-do-time.md](../alocacao-do-time.md#sprint-0--fundação) · Próximo: [Sprint 1](../sprint-1-nucleo/README.md)

## Pré-requisitos

- [ ] Todos com acesso de escrita ao repositório e ao Figma
- [ ] Node 22 e `corepack enable` (pnpm 10.28 pelo `packageManager`)
- [ ] Docker instalado (Supabase local)
- [ ] GitHub Pages ativo (Settings → Pages → GitHub Actions), workflow "Storybook" rodado e link do README conferido
- [ ] Todos leram o [PLANO.md](../PLANO.md)

## Ordem de execução

| # | Status | Task | Owner | Duração | Prio | Paralela? | Arquivo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 🟢 | Board, fluxo de Git e templates | Dev 1 | 0.5 dia | P0 | ✅ D1 | [01-board-e-fluxo-de-git.md](./01-board-e-fluxo-de-git.md) |
| 02 | ⏳ | Supabase gratuito e ambiente local | Dev 1 | 1 dia | P0 | ✅ D1 | [02-supabase-gratuito.md](./02-supabase-gratuito.md) |
| 03 | 🟢 | ADR-001 · Regras de tarefas | Dev 2 | 1.5 dia | P0 | ✅ D1 | [03-adr-regras-de-tarefas.md](./03-adr-regras-de-tarefas.md) |
| 04 | 🟢 | ADR-002 · Gamificação | Dev 2 | 1 dia | P0 | ⬅ 03 | [04-adr-gamificacao.md](./04-adr-gamificacao.md) |
| 05 | ⏳ | ADR-003 e ADR-004 · Acesso da criança e consistência | Dev 1 | 1 dia | P0 | ⬅ 06 (A) | [05-adr-acesso-e-consistencia.md](./05-adr-acesso-e-consistencia.md) |
| 06 | ⏳ | Spikes de risco (um por dev) | Todos | 0.5 dia cada | P0 | ✅ D2–D3 | [06-spikes.md](./06-spikes.md) |
| 07 | ⏳ | Módulos por funcionalidade e regra de dependência | Dev 3 | 0.5 dia | P0 | ✅ D1 | [07-modulos-e-regra-de-dependencia.md](./07-modulos-e-regra-de-dependencia.md) |
| S1-08 | ⏳ | Componentes web base (`@taskbot/ui`), adiantada do Sprint 1 | Dev 3 | 2.5 dias | P0 | ✅ D1–D4 | [08-componentes-web-base.md](../sprint-1-nucleo/08-componentes-web-base.md) |

## Dependências

```
03 (regras) ──→ 04 (gamificação)
06 Spike A ──→ 05 (acesso e consistência)
03, 04, 05 ──→ Sprint 1 (migração v2 e domínio)
07 (módulos) ──→ telas do Sprint 1 em diante
S1-08 (componentes web) ──→ S1-09 e S2-09, no Sprint 1
todas ──→ gate
```

## Ajustes no Figma

Para quem cuida do arquivo do Figma, sem bloquear o sprint:

- [ ] Levar ao Figma os valores derivados do alto contraste (superfícies, texto suave e bordas)
- [ ] Igualar os pontos de quebra das descrições das páginas de telas aos do Mapa de navegação (1200 e 768 px)
- [ ] Trocar o texto da tela de PIN para "ele troca o PIN", porque o PIN fica guardado só como hash
- [ ] Conferir as páginas de fundamentos do Storybook com o Figma

## Gate — D5 (04/12)

- [ ] ADR-001 a ADR-004 aceitos pelo time (cada um revisado por outro dev)
- [ ] Spikes A, B e C com resultado registrado e plano B, quando preciso
- [ ] Supabase de demonstração no ar e `supabase start` funcionando para os 3
- [ ] Inventário de telas revisado pelo time e propostas do Figma completo decididas nos ADRs
- [ ] Módulos por funcionalidade nos dois apps e regra de dependência rodando na CI
- [ ] Componentes web base (S1-08) mergeados e no Storybook
- [ ] Board com todas as tasks do plano

## Critério de aceite do sprint

- [ ] `docs/adr/0001` a `0004` no repositório, com diagramas (estados e acesso)
- [ ] Rascunhos de `docs/regras-de-tarefas.md` e `docs/gamificacao.md`
- [ ] `.env.example` atualizado com as variáveis do Supabase e instruções
- [ ] Gate aprovado
