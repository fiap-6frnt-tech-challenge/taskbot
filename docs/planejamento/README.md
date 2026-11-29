# Planejamento — Hackathon Fase 5 (TaskBot)

Planejamento do **TaskBot**, o projeto final do Hackathon Pós Tech FRNT · Fase 5 (tema **Parenting Tools**). O objetivo é entregar web e mobile sobre o mesmo estado persistido, com área completa dos responsáveis na web, área completa da criança no mobile, regras de tarefas e gamificação documentadas e testadas, acessibilidade comprovada, CI/CD e vídeo de até 15 minutos.

**Time:** 3 desenvolvedores · **Janela:** 30/11/2026 → 08/01/2027 (40 dias corridos, 5 sprints) · **Custo:** R$ 0 (só planos gratuitos e open source)
**Base:** este monorepo (`main`). Referências: briefing consolidado (`hackathon-parenting-tools.pdf`), briefing original da FIAP, visão geral do TaskBot e o [Design System no Figma](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System).

> Se o prazo oficial da FIAP for outro, desloque o calendário. A ordem das tasks, as durações e as dependências continuam valendo.

## Índice

- 📋 **[PLANO.md](./PLANO.md)** — plano geral: requisitos, ponto de partida, decisões, arquitetura alvo, regras propostas, metas, custos, riscos e verificação final
- 👥 **[alocacao-do-time.md](./alocacao-do-time.md)** — tracks, alocação por sprint e dependências entre os 3 devs
- 🖼️ **[Telas](../telas.md)** — inventário do Figma: 23 telas em 4 formatos, prioridade por plataforma e task de cada uma
- 🧭 **[ADRs](../adr/0000-modelo.md)** — modelo e registros de decisão de arquitetura

### Sprints

| Sprint | Foco | Dias | Datas |
| --- | --- | --- | --- |
| **[0 — Fundação](./sprint-0-fundacao/README.md)** | Supabase gratuito, regras de tarefas e gamificação, acesso da criança, spikes, módulos dos apps e componentes web (adiantados) | 5 | 30/11 → 04/12 |
| **[1 — Núcleo](./sprint-1-nucleo/README.md)** | Banco v2 com RLS por papel e RPCs atômicas, domínio completo, sessão web, componentes base | 9 | 05/12 → 13/12 |
| **[2 — Rotina e confirmação](./sprint-2-rotina-e-confirmacao/README.md)** | Painel, fila, tarefas, família e agenda (web); Meu dia, tarefa guiada, foco, ajuda e escolhas (mobile); integração | 9 | 14/12 → 22/12 |
| **[3 — Gamificação e preferências](./sprint-3-gamificacao-e-preferencias/README.md)** | Oficina, loja, trocas, alertas, preferências aplicadas, entrega contínua, segurança (feriados) | 9 | 23/12 → 31/12 |
| **[4 — Qualidade e entrega](./sprint-4-qualidade-e-entrega/README.md)** | E2E, auditoria de acessibilidade, documentação, vídeo, release v1.0.0 e entrega na FIAP | 8 | 01/01 → 08/01 |

Cada pasta de sprint tem um `README.md` (objetivo, ordem de execução, dependências, gate) e **um arquivo por task** (contexto, implementação, validação e cuidados).

## Como usar

1. Leia o **[PLANO.md](./PLANO.md)**, principalmente "Ponto de partida", "Decisões" e "Regras propostas".
2. Crie o board a partir das tasks ([S0-01](./sprint-0-fundacao/01-board-e-fluxo-de-git.md)) e distribua conforme o **[alocacao-do-time.md](./alocacao-do-time.md)**.
3. Em cada sprint, siga o `README.md` da pasta e os arquivos de task na ordem indicada.
4. Feche cada sprint pelo gate antes de avançar.

**Prioridades:** **P0** = requisito do briefing, não cortar · **P1** = qualidade, cortar só se atrasar · **P2** = extra, só com folga.
**Status:** ✅ feita · 🟢 implementada (aguarda merge) · ⏳ pendente
