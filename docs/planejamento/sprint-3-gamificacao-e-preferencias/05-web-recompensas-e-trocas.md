# S3-05 — Web: Recompensas, trocas e acompanhamento

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/recompensas-e-trocas` |
| **Depende de** | S1-06 |
| **Desbloqueia** | S4-01 |

## Contexto

O briefing pede cadastro de experiências com custo em pontos e o acompanhamento da evolução e das trocas de cada criança (p. 11). No Figma, são as telas "Pais · Recompensas" ("O que a família pode viver junta") e "Pais · Trocas e extrato".

As regras de trocas, extrato e acompanhamento estão no [ADR-002](../../adr/0002-gamificacao.md) e nas seções [8](../../gamificacao.md#8-indicador-de-domínio), [12](../../gamificacao.md#12-trocas) e [13](../../gamificacao.md#13-extrato-e-histórico) da gamificação.

## Implementação

1. **Recompensas:**
   - lista, criar, editar e arquivar, nunca excluir;
   - campos: nome (até 60 caracteres), ícone, custo de 1 a 500 peças e "vira selo de família" (desligado por padrão);
   - texto do Figma: "Prefira experiências juntos a objetos. Elas aparecem na loja das duas interfaces.";
   - as mensagens de erro ficam perto do campo, a partir do `dados_invalidos` do domínio;
   - mudar o custo ou arquivar não muda os pedidos que já existem. A experiência arquivada sai da loja, e os pedidos dela continuam podendo ser decididos.
2. **Trocas**, sempre por RPC atômica:
   - "Pedido aguardando você" com o texto do Figma: "Lia quer trocar 50 peças por 'Passeio no parque'" e "saldo de Lia: 62 peças, fica com 12 · vira selo de família";
   - "Combinar data e aprovar" (o dia é opcional) leva a combinada e debita. "Agora não" recusa e libera a reserva;
   - na troca combinada, mudar o dia e "Marcar como realizada", que dá o selo de família quando a experiência vira selo;
   - P1: "Desmarcar a troca", com estorno;
   - conflito: se outro responsável decidiu antes, a tela mostra quem fez e quando ("Já aprovada por Ana às 18h02");
   - histórico com quem decidiu e quando.
3. **Extrato por filho**, com o filtro de período ("Esta semana") e o saldo depois de cada linha:
   - tarefa, com quem confirmou ou "automática";
   - bônus ("Bônus de constância · 5 dias", do TaskBot);
   - reserva (pedido aguardando);
   - troca (combinada e, depois, realizada);
   - estorno ("desfeita por Ana").

   Ao lado, "Pedidos de Lia" lista todos os pedidos com o estado.
4. **Acompanhamento**, uma criança por vez, sem comparar irmãos:
   - peça do robô por habilidade, com o nível e "X de Y vezes por conta própria" nas últimas 4 semanas;
   - conquistas da criança (patentes ou páginas do manual, peças raras e selos de família).

## Validação

- [x] Troca "Escolher o filme da sexta" pedida no app e aprovada na web, com débito e extrato corretos (pedida pela mesma RPC do app, `request_redemption`, porque a Loja do app é a S3-04)
- [x] Aprovar a mesma troca em duas abas gera um débito só
- [x] "Combinar data e aprovar" e "Agora não" ao mesmo tempo: vale o primeiro, e o outro responsável vê quem fez e quando (G9 da [gamificação](../../gamificacao.md#g9--dois-responsáveis-decidem-a-mesma-troca))
- [x] "Agora não" libera a reserva sem lançamento no extrato
- [x] Realizar "Cozinhar juntos" dá o selo de família a Lia e a Theo, uma vez só
- [x] A soma das linhas do extrato bate com o saldo, e o disponível desconta as reservas
- [x] Formulário de recompensa e decisão de trocas só com teclado e com leitor de tela (teclado testado; leitor de tela só pelos nomes acessíveis e pelo axe, sem um leitor de verdade)

## Cuidados

- **Recompensas:** lista com "Editar" e "Remover" em cada linha. O Figma só mostra "Remover", mas a task pede editar, então "Editar" segue o mesmo padrão da Agenda escolar (o formulário ao lado vira "Editar experiência"). "Remover" arquiva, depois de confirmar num diálogo: a experiência sai da loja, e os pedidos dela continuam. Os erros do `dados_invalidos` aparecem embaixo do campo, e o foco vai para o primeiro campo com erro.
- **Ícones:** uma lista curta de ícones do design system que combinam com experiências ("Passeio ou cinema", "Cozinhar", "Jogos e esporte" e outros). Ícone desconhecido vira a estrela.
- **Trocas:** "Pedido aguardando você" junta os pedidos de todas as crianças. "Combinar data e aprovar" abre um diálogo com o dia opcional. "Agora não" decide na hora. Na troca combinada, "Mudar dia" e "Marcar como realizada". Toda decisão passa pela RPC atômica.
- **Mudar o dia:** não existia. Entrou `rescheduleRedemption` no domínio (porta, memória e Supabase) e a RPC `reschedule_redemption` na migração `20261220000000_mudar_dia_da_troca.sql`. Só vale na troca combinada; o histórico registra `mudar_dia_troca`. A migração precisa ir para o Supabase hospedado junto com as outras (S3-00).
- **Conflito (G9):** com o Supabase, o aviso diz quem decidiu e quando ("Caio escolheu “Agora não” às 09h51"). No modo demonstração, o domínio em memória não manda o nome, e o aviso fica genérico ("outro responsável decidiu antes").
- **Extrato:** filtro "Esta semana", "Semana passada" e "Últimos 30 dias", no fuso da família (`getStatement` ganhou o fuso, que antes era o do servidor). Do mais novo para o mais antigo. A reserva mostra "disponível", porque não muda o saldo; o topo mostra saldo, reservadas e disponíveis.
- **Pedidos:** um cartão por criança, a escolhida primeiro. Cada pedido mostra o estado e quem decidiu e quando.
- **Acompanhamento:** a peça por habilidade, com o nível e "X de Y vezes por conta própria", já estava no cartão do robô do Painel (S2-05). Entrou ali o cartão "Conquistas de Lia", com patentes ou páginas do manual, peças raras e selos de família, uma criança por vez.
- **Menu:** o contador de "Trocas e extrato" conta os pedidos aguardando da família.
- **Medidas do Figma (1440 e 390 px):** título Pais/Display 32/115%; sobrelinha 12/130%; títulos dos cartões 20/120%; nomes, lançamentos e valores 16/150% peso 600; detalhes, datas e saldos 13/140%. O texto do selo de custo está em 600, como na ficha do componente; nesta tela o Figma usa 400.
- **Testado** contra o Supabase local, com Ana e Caio, Lia e Theo, em 1440 e 390 px: os itens de Validação, axe sem violações graves e o E2E da web. Os pedidos da criança foram feitos pela RPC do app.
- **Falta testar** leitor de tela de verdade, o app pedindo a troca (S3-04) e o Supabase hospedado. "Desmarcar a troca" (P1) ficou de fora.
