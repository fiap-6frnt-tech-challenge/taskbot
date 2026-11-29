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

A loja ("Troque peças por momentos") é obrigatória na área da criança (briefing p. 9). As regras de reserva e de pedido idempotente estão no S1-06 e nas RPCs do S1-02.

## Implementação

1. Lista de experiências ativas da família com custo, a marca "vira selo de família" e o "saldo disponível" (saldo − pedidos aguardando) explicado em linguagem simples.
2. Pedir troca com confirmação; botão desabilitado com o motivo quando falta saldo ("Faltam 3 peças. Que tal uma tarefa da noite?").
3. "Meus pedidos" com os estados do ADR-002:
   - aguardando, que a criança pode cancelar;
   - combinada ("Aprovada · combinar dia");
   - realizada;
   - recusada e cancelada.
4. Tempo real: aprovação na web atualiza o pedido e o saldo no app.

## Validação

- [ ] Cenário "Saldo insuficiente": a troca não é criada e nada é debitado
- [ ] Toque duplo em "Pedir" cria um pedido só
- [ ] Toda a loja funciona com TalkBack
