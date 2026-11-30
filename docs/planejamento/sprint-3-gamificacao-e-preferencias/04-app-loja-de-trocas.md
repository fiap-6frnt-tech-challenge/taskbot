# S3-04 — App: Loja de trocas

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/app-loja` |
| **Depende de** | S1-06, S2-03 |
| **Desbloqueia** | S4-01 |

## Contexto

A loja ("Troque peças por momentos") é obrigatória na área da criança (briefing p. 9). As regras de reserva e de pedido idempotente estão no S1-06 e nas RPCs do S1-02. Os estados, os textos e os exemplos estão no [ADR-002](../../adr/0002-gamificacao.md) e na [seção 12 da gamificação](../../gamificacao.md#12-trocas).

## Implementação

1. **Lista** das experiências ativas da família, com o custo e a marca "vira selo de família".
   - O contador mostra o saldo disponível: o saldo menos os pedidos aguardando.
   - Com um pedido aguardando, a explicação vem em linguagem simples, como "Você tem 12 peças para usar. 50 estão guardadas no pedido do Passeio no parque."
2. **Pedir troca**, com confirmação.
   - Sem saldo disponível, o botão fica desabilitado com o texto do Figma: "Faltam 4 peças".
   - Se o servidor devolver `saldo_insuficiente` (outro pedido passou antes), a tela mostra o mesmo texto e atualiza o saldo.
   - Tocar de novo devolve o mesmo pedido.
3. **"Meus pedidos"**, com os estados e os textos do ADR-002:

   | Estado | Texto | Ação |
   | --- | --- | --- |
   | Aguardando | "Pedido enviado. As peças ficam guardadas até seu responsável responder." | "Cancelar pedido" |
   | Combinada | "✓ Aprovada · combinar dia" ou "Combinado para sáb, 28" | — |
   | Realizada | "★ Realizada" | — |
   | Recusada | "Agora não. As peças estão livres de novo para outra troca." | — |
   | Cancelada | "Pedido cancelado. As peças estão livres de novo." | — |

4. **Tempo real:** a decisão na web atualiza o pedido e o saldo no app.
5. No Laboratório, a tela é a mesma ("Trocas"), com os tokens do modo.

## Validação

- [ ] Cenário "Saldo insuficiente": a troca não é criada e nada é debitado
- [ ] Toque duplo em "Pedir" cria um pedido só
- [ ] Pedir reduz o saldo disponível na hora; cancelar ou ter o pedido recusado devolve as peças ao disponível, sem linha de estorno
- [ ] Com saldo para uma troca só, o segundo pedido mostra "Faltam N peças" (G8 da [gamificação](../../gamificacao.md#g8--cenário-e-duas-trocas-em-sequência))
- [ ] Nenhum texto da loja fala em perda: as peças "ficam guardadas" e "estão livres de novo"
- [ ] Toda a loja funciona com TalkBack
