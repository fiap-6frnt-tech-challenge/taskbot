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

- [ ] Troca "Escolher o filme da sexta" pedida no app e aprovada na web, com débito e extrato corretos
- [ ] Aprovar a mesma troca em duas abas gera um débito só
- [ ] "Combinar data e aprovar" e "Agora não" ao mesmo tempo: vale o primeiro, e o outro responsável vê quem fez e quando (G9 da [gamificação](../../gamificacao.md#g9--dois-responsáveis-decidem-a-mesma-troca))
- [ ] "Agora não" libera a reserva sem lançamento no extrato
- [ ] Realizar "Cozinhar juntos" dá o selo de família a Lia e a Theo, uma vez só
- [ ] A soma das linhas do extrato bate com o saldo, e o disponível desconta as reservas
- [ ] Formulário de recompensa e decisão de trocas só com teclado e com leitor de tela
