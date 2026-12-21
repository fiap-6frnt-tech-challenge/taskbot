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

- [x] Cenário "Gamificação": aprovação na web → peça e evolução no app → celebração da patente nova
- [x] A celebração aparece uma vez; abrir o Meu dia de novo não repete (G10 da [gamificação](../../gamificacao.md#g10--a-conquista-celebra-uma-vez-e-sobrevive-à-troca-de-interface))
- [x] Desfazer a aprovação depois da celebração mantém a patente e o nível da peça (G4)
- [x] Lia no Laboratório vê as mesmas conquistas como páginas do manual ("5 de 16 páginas" no G10)
- [x] Nenhuma animação passa das durações aprovadas; nada pisca mais de 3 vezes por segundo
- [ ] TalkBack descreve o robô e cada conquista (no navegador, só os nomes acessíveis e o axe; falta um aparelho ou emulador com TalkBack)

## Cuidados

- **Dados:** entraram os casos de uso `getWorkshop` e `getCelebration` no domínio, com testes em `packages/domain/test/oficina.test.ts`. As conquistas vêm na ordem em que foram ganhas, e só as de nível são numeradas ("Patente Nº 001"). `pendingSeals` traz as experiências ativas que viram selo de família e ainda não viraram.
- **Mascote:** o desenho segue o estágio geral (`mascotStage`), com as 4 variantes do Figma e a "4 Turbo com peças raras". As peças raras são camadas recortadas dessa variante e aparecem em qualquer estágio. A cor do corpo troca só a cabeça: a lente lavanda dos óculos aurora fica como está.
- **Ordem das peças:** a vitrine e o texto alternativo começam pela Hélice, como no Figma e nesta task. A árvore do Laboratório começa por Autocuidado, como na tela Habilidades do Figma.
- **Bloqueadas:** em vez de 12 patentes e 16 páginas vazias, aparece só o próximo nível de cada peça (até 4 "Patente secreta" ou "Página bloqueada"). A contagem ("8 de 12 patentes", "5 de 16 páginas") mostra o total.
- **Laboratório:** a tela Habilidades também mostra as peças raras e os selos de família, que o Figma só põe na Oficina, para nada sumir quando a interface muda.
- **Celebração:** no Meu dia, pelo tempo real (`useTempoRealDaOficina`, em `task_completions` e `redemptions`). O `markAchievementSeen` roda quando o diálogo abre. No Ateliê, a peça encaixa em 700 ms, 4 faíscas giram 90° em 800 ms, e a melodia (`melodia-nivel.wav`, 0,89 s) toca se os sons estão ligados. No Laboratório, só o brilho (2 pulsos em 1,6 s) e o carimbo "Desbloqueado", que não existe no Figma e entrou no `Carimbo` da web e do nativo. Com baixo estímulo ou movimento reduzido, a celebração fica parada, sem faíscas e sem som.
- **Bônus de constância:** entra na fila de avisos ("Bônus de constância: +5 peças"), depois de "tarefa aprovada!". O aparelho guarda quais bônus já mostrou. Um Desfazer que estorna o bônus o tira da celebração. Se o responsável aprovar de novo, o bônus volta e aparece outra vez.
- **Aba:** "Oficina" com o robô no Ateliê e "Habilidades" com a engrenagem no Laboratório, entre Meu dia e Loja, como no Figma.
- **Medidas:** a patente tem 260 px no Figma; no app, ela cresce até 360 px para o título não quebrar tanto no celular. Em 640 px ou mais, "Como cresce", peças raras e selos ficam em duas colunas.
- **Rolagem focável:** a Oficina não tem botões, e o axe acusava `scrollable-region-focusable`. A rolagem da tela recebe foco pelo teclado.
- **Design System:** os componentes estão no `@taskbot/ui` (web, para o acompanhamento da S3-05) e no `@taskbot/ui-native`, com props e textos em `@taskbot/ui/conquistas`. Os ícones novos (hélice, braço, antena, núcleo, óculos e robô) vieram da página Ícones do Figma. As histórias estão em "Componentes/Conquistas" e "Nativos/Conquistas".
- **Meu dia sem tempo real (já era assim):** o contador e o cartão da tarefa só mudam ao voltar para a aba ou puxar para atualizar. A celebração e a Oficina mudam na hora.
- **Testado** contra o Supabase local, com Playwright no Expo web (390 e 1024 px). As aprovações e o Desfazer foram feitos pelas RPCs, como na web. Passaram:
  - G1, G4 e G10 com Lia: a celebração chega em cerca de 2 s, sem recarregar;
  - a melodia toca uma vez;
  - Desfazer mantém "1 de 12 patentes" e a Hélice Montado, e aprovar de novo não celebra;
  - no Laboratório, "5 de 16 páginas" e "Hélice · Organização · Nv 2 · Beta";
  - Theo com duas conquistas juntas e o carimbo;
  - a celebração parada e sem som no baixo estímulo.

  O axe só acusa `document-title`, porque o Expo web não põe `<title>`, o que já acontecia antes.
- **Falta testar:** TalkBack, o som e a animação num aparelho Android, e o Supabase hospedado (S3-00).
