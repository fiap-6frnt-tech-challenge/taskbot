# S0-01 — Tokens alinhados ao Figma ✅

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Status** | ✅ feita em 28/11 (commit `72f682f`) |
| **Desbloqueia** | S0-02, S1-08, S1-10, S3-07, S3-10 |

## Contexto

Os tokens de `@taskbot/design-tokens` estavam fora do Figma: a cor da marca (`#7B6CF6` com texto branco, 3,95:1) reprovava no AA, não havia alto contraste, o nível A+++ era 150% (o Figma pede 140%) e espaço, raio e alvo de toque divergiam.

## O que foi feito

1. Cores semânticas da coleção "Cor" (23 variáveis, claro e escuro) e cores de habilidade por tema.
2. Alto contraste com os valores do Figma; superfícies, texto suave e bordas derivados da regra "reforça bordas e texto".
3. Tipografia por modo, fontes de leitura (×1,12 e ×1,22), 4 níveis (100, 112,5, 125 e 140%).
4. Escala de espaço, raios por modo, alvo mínimo de 48 px, botão grande de 64 px no Ateliê, anel de foco 3 px/3 px.
5. Sombras, fundos, animações e sons como tokens.
6. `toCss()` com `data-contraste`, `data-fonte` e `data-fonte-nivel`; medidas de toque em `max(px, rem)`.
7. 47 testes: contraste AA em 4 combinações, valores da tabela do Figma, níveis, alvos e CSS.

## Pendências

- [ ] Levar ao Figma os valores derivados do alto contraste (superfícies, texto suave e bordas)
- [ ] Revisar a página "Cores" do Storybook com o time de design (se houver)
