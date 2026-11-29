# S3-09 — App: Oficina, conquistas e mascote

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/oficina` |
| **Depende de** | S1-06, S2-09 |
| **Desbloqueia** | S4-02, S4-08 |

## Contexto

"Meu progresso" é obrigatório (briefing p. 9). O Figma traz o mascote (8 expressões, 5 estágios, 4 cores do corpo) e as conquistas: patente de inventor, manual técnico, peça rara, selo de família e vitrine do robô, com "bloqueado = contorno tracejado, sem cinza punitivo". As telas são duas:

- "Oficina" (Ateliê): pasta de patentes, peças raras e selos de família;
- "Habilidades" (Laboratório): árvore com 4 níveis por habilidade e manual técnico.

## Implementação

1. **Mascote** em SVG (`react-native-svg` e versão web): expressões e estágios do Figma, cor do corpo escolhida pelo responsável; texto alternativo com a expressão e as peças.
2. **Oficina ("Projeto Hélice"):** o robô montado; uma peça por habilidade com o estágio; "peças por autonomia"; Ateliê com patentes, Laboratório com manuais técnicos e árvore de habilidades (4 níveis com nome em cada habilidade, conforme o ADR-002).
3. **Conquistas:** ganhas e bloqueadas (tracejado), peças raras e vitrine; nada some.
4. **Celebração:** ao abrir o Meu dia depois de uma conquista nova (`markAchievementSeen`): peça encaixando, faíscas e melodia, conforme a tabela de "Movimento e som"; uma vez só; estática no baixo estímulo.
5. Componentes de conquista também em `@taskbot/ui`, para o acompanhamento na web (S3-05).

## Validação

- [ ] Cenário "Gamificação": aprovação na web → peça e evolução no app → celebração da patente nova
- [ ] Nenhuma animação passa das durações aprovadas; nada pisca mais de 3 vezes por segundo
- [ ] TalkBack descreve o robô e cada conquista
