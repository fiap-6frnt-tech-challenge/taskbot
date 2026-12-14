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
- [x] "Escolher outra" troca a opção até Começar; depois, a escolha não muda
- [x] Escolher duas vezes não cria duas tarefas no dia
- [x] As opções não escolhidas não aparecem como não realizadas no painel

## Cuidados

- **Tela de escolha:** rota `/escolher`, aberta pelo Meu dia enquanto a tarefa está A fazer. Tocar grava a opção. "Começar" abre a tarefa guiada, que mostra "Boa escolha!".
- **Ordem livre:** os botões Subir e Descer e a alça de arrastar aparecem quando o período tem duas ou mais tarefas de ordem livre. No modo simples, que mostra uma tarefa só, eles não aparecem.
- **Painel dos responsáveis:** "Hoje" segue a ordem trocada (`applyDayOrder`, a mesma regra do Meu dia), na web e no app.
- **Limite conhecido:** se o responsável mudar o período de uma tarefa de ordem livre com "Só hoje", `reorder_day` recusa a troca no período novo, porque confere o período original.
- **Arrastar:** a alça usa o gesto do `react-native-gesture-handler`, para a lista não rolar junto. O cartão precisa de `collapsable={false}`: sem isso, o iOS cancela o toque no primeiro movimento.
- **Medidas do Figma:** no formato App, título 27, apoio 18 e "Começar" 21. Os papéis dos tokens (`display` tem 38) não têm esses tamanhos, então a tela passa a medida no `papel`.
- **Título do Cartão de tarefa:** 28 no Ateliê e 21 no Laboratório em tela estreita, como nas telas de celular do Figma. Os 36 e 26 da ficha do componente valem na tela larga.
- **Letra cortada no iPhone:** o React Native não centraliza o texto quando a entrelinha é menor que a altura da fonte, e a Baloo 2 é bem alta. O `Texto` compensa isso (`centralizarNaLinha`). Fonte nova precisa entrar em `ALTURA_NATURAL`.
- **Testado** em modo demonstração no simulador do iPhone 17 (iOS 26.5, Expo Go) e no Expo web: escolha, botões e arrastar.
- **Falta testar** com TalkBack e VoiceOver, no Android e em aparelho de verdade.
