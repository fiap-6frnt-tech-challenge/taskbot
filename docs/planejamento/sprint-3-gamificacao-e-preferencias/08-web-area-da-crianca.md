# S3-08 — Web: área da criança mínima (P1)

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P1 |
| **Branch** | `dev2-web/area-da-crianca` |
| **Depende de** | S1-05, S2-09 |
| **Desbloqueia** | S4-01 |

## Contexto

A área da criança na web é opcional (briefing p. 6), mas o E2E automatizado precisa executar uma tarefa. Uma versão mínima na web deixa a jornada inteira no Playwright. O Figma tem todas as telas da criança também nos formatos web. Aqui entram só Quem vai usar, PIN, Meu dia e Tarefa guiada; o resto é P2 ([inventário](../../telas.md#criança)).

## Implementação

1. Rota `(crianca)` com seleção de perfil e PIN (mesmo fluxo do ADR-003 na web).
2. Meu dia com os componentes de rotina e a tarefa com etapas, "Preciso de ajuda" e envio.
3. Preferências da criança aplicadas (mesmos atributos dos tokens).

## Validação

- [ ] Fluxo completo pelo teclado
- [ ] Usado pelo E2E do S4-01

## Se for cortada

O E2E faz o passo da criança chamando as RPCs com uma sessão de criança de teste. Registre o corte no README do sprint.
