# S4-07 — Storybook final (P1)

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 0.5 dia |
| **Prioridade** | P1 |
| **Branch** | `dev3-app/storybook-final` |
| **Depende de** | S3-11, S4-06 |
| **Desbloqueia** | S4-08 |

## Contexto

O Storybook é a documentação do Design System entregue aos avaliadores (critério "Design System e componentes", 4 pontos).

## Implementação

1. Revisar todas as histórias: descrição, variantes do Figma, estados e link para o componente no Figma (`@storybook/addon-designs`).
2. Testes das histórias na CI (`@storybook/addon-vitest` com axe), se couber no tempo.
3. Página "Como usar" com exemplos de composição (cartão de tarefa na linha do tempo, linha de aprovação na fila).
4. Publicar e conferir o link do README.

## Validação

- [ ] Toda peça usada nas telas tem história
- [ ] Storybook publicado na versão da tag `v1.0.0`
