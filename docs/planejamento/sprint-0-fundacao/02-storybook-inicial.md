# S0-02 — Storybook inicial ✅

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Status** | ✅ feita em 28/11 (commit `72f682f`) · publicação aguardando o GitHub Pages |
| **Desbloqueia** | S1-08, S1-10, S2-09, S3-11 |

## Contexto

O briefing pede uma estratégia de Design System com tokens, componentes reutilizáveis e estados de interação (p. 27). O time decidiu documentar no Storybook.

## O que foi feito

1. Workspace `apps/storybook` (Storybook 10.6 + Vite 8), addons de documentação e de acessibilidade (axe), telemetria desligada.
2. Páginas de fundamentos geradas a partir dos tokens: Introdução, Acessibilidade, Cores (com tabelas de contraste), Tipografia, Espaço/raio/sombra e Movimento e som.
3. Barra de ferramentas: modo, tema, contraste, fonte, tamanho e baixo estímulo.
4. Fontes self-hosted com Fontsource, inclusive OpenDyslexic.
5. Build na matriz da CI e workflow `storybook.yml`, que publica no GitHub Pages quando ele está ativo.

## Pendências

- [ ] Ativar o GitHub Pages (Settings → Pages → Source: GitHub Actions) e rodar o workflow "Storybook" pelo botão "Run workflow"
- [ ] Conferir o link publicado no README: https://fiap-6frnt-tech-challenge.github.io/taskbot/
