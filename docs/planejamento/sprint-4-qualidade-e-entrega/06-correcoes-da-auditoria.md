# S4-06 — Correções da auditoria

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 2 (web) + Dev 3 (app) |
| **Duração** | 1 dia cada |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/correcoes` · `dev3-app/correcoes` |
| **Depende de** | S4-02 |
| **Desbloqueia** | S4-07, S4-08 |

## Contexto

A auditoria (S4-02) gera uma lista priorizada de problemas de acessibilidade, UX e bugs encontrados no smoke.

## Implementação

1. Corrigir na ordem: bloqueia uma jornada → viola WCAG AA → incomoda.
2. Cada correção com teste ou história que evite a regressão.
3. O que não der tempo vira "limitação conhecida" no `docs/design-e-acessibilidade.md`, com o motivo.

## Validação

- [ ] Nenhum problema que bloqueie jornada aberto em 07/01
- [ ] axe e Lighthouse repetidos depois das correções, com os números registrados

## Cuidados

- **Uma branch só** (`dev2-web/correcoes-da-auditoria`) para web e app, num PR único.
- **Resultado e números** ficam em [design e acessibilidade](../../design-e-acessibilidade.md#correções-da-s4-06). Os relatórios da auditoria continuam em `docs/evidencias/`, e os repetidos depois das correções têm o sufixo `-s4-06`.
- **Rolagem do editor de tarefas:** o `matchMedia("(min-width: 1200px)")` repete o ponto de quebra de `.duasColunas` em `tarefas.module.css`. Se um mudar, o outro muda junto.
- **Carimbo sem opacidade na animação:** com `opacity: 0` no começo, o texto passava pela tela com contraste abaixo de 4,5:1. Por isso o script do axe no Storybook não espera mais 800 ms: se a animação voltar a esmaecer o texto, ele falha.
- **Rótulos no estado ocupado:** o nome acessível começa pelo texto visível (WCAG 2.5.3). Na web, o `BotaoDeEnvio` recebe `alvo` e monta o rótulo a partir do texto do botão.
