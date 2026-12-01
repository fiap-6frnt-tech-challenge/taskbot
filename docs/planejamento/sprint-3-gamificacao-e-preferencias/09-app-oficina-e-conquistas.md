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

Os níveis, os nomes, as conquistas e a representação por idade estão no [ADR-002](../../adr/0002-gamificacao.md) e nas seções [6](../../gamificacao.md#6-níveis-e-estágios), [7](../../gamificacao.md#7-estágio-geral-do-mascote), [9](../../gamificacao.md#9-conquistas) e [15](../../gamificacao.md#15-representação-por-idade-e-por-necessidade) da gamificação.

## Implementação

1. **Mascote** em SVG (`react-native-svg` e versão web).
   - Expressões e estágios do Figma, com a cor do corpo escolhida.
   - O estágio geral é o `mascotStage` do domínio: a média dos níveis das 4 peças, arredondada para baixo.
   - As peças raras ganhas aparecem no robô em qualquer estágio. A variante "4 Turbo com peças raras" é o estágio 4 com as três. Escolher quais aparecem é P2.
   - O texto alternativo diz o estágio e as peças, como "Faísca, estágio Funcionando. Hélice Turbo, Braços Funcionando, Antena Montado, Coração do peito Funcionando. 46 peças".
2. **Oficina (Ateliê):**
   - o robô montado e uma linha por peça, com o nome do estágio e 4 pontos ("Hélice · Organização · Turbo");
   - "Como o [nome do robô] cresce", com "Por conta própria +25 · Com lembrete +12 · Com ajuda +6" e "Nenhuma conquista se perde. Pedir ajuda também conta.";
   - pasta de patentes ("4 de 12 patentes"). O número é a ordem em que a criança ganhou ("Patente Nº 001"), a assinatura é "Patente de Lia · 12/11", e a bloqueada diz "Patente secreta · Continue montando seu robô". Os títulos vêm do [catálogo](../../gamificacao.md#catálogo-das-patentes);
   - peças raras e selos de família.
3. **Habilidades (Laboratório):**
   - resumo com "% por conta própria" (últimas 4 semanas), "N/4 módulos estáveis" (peças no Nv 3 ou acima) e o saldo disponível de peças;
   - a árvore com os 4 níveis de cada habilidade, com os nomes do ADR-002. Os níveis aparecem como desbloqueado, em progresso (com a barra "85/100 XP") ou bloqueado. No Nv 4, a barra some;
   - manual técnico ("N de 16 páginas"), com as 4 páginas Nv 1 já abertas.
4. **Conquistas:** ganhas e bloqueadas (tracejado com cadeado, sem cinza punitivo). Nada some.
   - Trocar de interface mantém tudo: as patentes viram páginas do manual.
   - Um Desfazer do responsável não tira a patente nem baixa a peça.
5. **Celebração** ao abrir o Meu dia depois de uma conquista nova (`markAchievementSeen`), uma vez só.
   - Várias conquistas juntas viram uma celebração só, com a lista.
   - Ateliê: peça encaixando, faíscas e melodia. Laboratório: só brilho e carimbo. A tabela de "Movimento e som" dá as durações.
   - Com baixo estímulo, a celebração fica estática e sem som.
   - O bônus de constância aparece como mensagem curta ("Bônus de constância: +5 peças"), sem contagem antes.
6. **Textos neutros**, porque a criança não tem campo de gênero: "Por conta própria" no lugar de "Sozinha", "Patente de Lia" no lugar de "Inventora Lia", e os nomes de nível do ADR-002 ("Faz a sua parte"). A peça de Ajudar em casa se chama "Coração do peito" nas duas telas.
7. Componentes de conquista também em `@taskbot/ui`, para o acompanhamento na web (S3-05).

## Validação

- [ ] Cenário "Gamificação": aprovação na web → peça e evolução no app → celebração da patente nova
- [ ] A celebração aparece uma vez; abrir o Meu dia de novo não repete (G10 da [gamificação](../../gamificacao.md#g10--a-conquista-celebra-uma-vez-e-sobrevive-à-troca-de-interface))
- [ ] Desfazer a aprovação depois da celebração mantém a patente e o nível da peça (G4)
- [ ] Lia no Laboratório vê as mesmas conquistas como páginas do manual ("5 de 16 páginas" no G10)
- [ ] Nenhuma animação passa das durações aprovadas; nada pisca mais de 3 vezes por segundo
- [ ] TalkBack descreve o robô e cada conquista
