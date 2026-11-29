# S2-12 — App: Eu escolho

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 0.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/eu-escolho` |
| **Depende de** | S1-05, S2-10 |
| **Desbloqueia** | S4-01 |

## Contexto

O briefing aceita uma ou as duas modalidades (p. 8); o TaskBot implementa as duas: escolher 1 de 3 e decidir a ordem. As regras já estão no domínio (S1-05).

## Implementação

1. Cartão "Eu escolho! Qual você quer fazer?" com as 3 opções grandes; ao escolher, as outras saem do dia e aparece "Boa escolha!".
2. Ordem livre: "Ordem trocada. Você decide!" com arrastar e, como alternativa acessível, botões "subir" e "descer" em cada item.
3. A escolha e a nova ordem aparecem para os responsáveis no painel (histórico preservado).

## Validação

- [ ] Reordenar funciona sem arrastar (TalkBack e botões)
- [ ] Escolher duas vezes não cria duas tarefas no dia
