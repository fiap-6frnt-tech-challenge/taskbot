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

O briefing aceita uma ou as duas modalidades (p. 8); o TaskBot implementa as duas: escolher 1 de 3 e decidir a ordem. As regras já estão no domínio (S1-05) e na [seção 13 das regras de tarefas](../../regras-de-tarefas.md#13-eu-escolho). O "Eu escolho" é uma tarefa só, com 3 opções que valem as mesmas peças e a mesma habilidade ([ADR-001](../../adr/0001-regras-de-tarefas.md)).

## Implementação

1. Cartão "Eu escolho! Qual você quer fazer?" com as 3 opções grandes e o texto do Figma: "Seus responsáveis combinaram estas 3. Qualquer uma vale as mesmas peças e faz o [peça do robô] crescer."
   - Tocar numa opção marca "Sua escolha" e mostra "Começar: [opção]" e "Escolher outra".
   - "Escolher outra" troca a opção enquanto a tarefa não começou. Em "Começar", a escolha fica valendo, o botão some, as outras opções saem do dia e aparece "Boa escolha!".
2. Ordem livre: "Ordem trocada. Você decide!" com arrastar e, como alternativa acessível, botões "subir" e "descer" em cada item. Só as tarefas com ordem livre do período trocam de lugar; as outras ficam onde estão. A ordem vale só para hoje.
3. A escolha e a nova ordem aparecem para os responsáveis no painel (histórico preservado).

## Validação

- [ ] Reordenar funciona sem arrastar (TalkBack e botões)
- [ ] "Escolher outra" troca a opção até Começar; depois, a escolha não muda
- [ ] Escolher duas vezes não cria duas tarefas no dia
- [ ] As opções não escolhidas não aparecem como não realizadas no painel
