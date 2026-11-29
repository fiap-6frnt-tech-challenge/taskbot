# S3-11 — Storybook: componentes nativos e estados (P1)

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 0.5 dia |
| **Prioridade** | P1 |
| **Branch** | `dev3-app/storybook-nativo` |
| **Depende de** | S0-06 (Spike C), S2-09 |
| **Desbloqueia** | S4-07 |

## Contexto

A documentação do Design System fica no Storybook. Os componentes web já nascem com histórias; os nativos precisam aparecer ao lado deles para mostrar a coerência entre plataformas.

## Implementação

1. Seguir o caminho do Spike C: histórias dos componentes de `@taskbot/ui-native` via `@storybook/react-native-web-vite` (Storybook próprio composto por `refs` no principal) ou, no plano B, páginas MDX com capturas.
2. Página "Componentes · Web × Nativo" com o mesmo componente lado a lado.
3. Conferir que todas as histórias têm os estados (normal, foco, desabilitado, carregando, erro, sucesso, quando fizer sentido).

## Validação

- [ ] Storybook publicado com as duas plataformas
- [ ] axe sem violações sérias nas histórias

## Se for cortada

Os nativos ficam documentados no README do pacote, com capturas.
