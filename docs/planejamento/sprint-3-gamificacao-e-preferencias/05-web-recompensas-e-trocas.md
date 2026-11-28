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

O briefing pede cadastro de experiências com custo em pontos e o acompanhamento da evolução e das trocas de cada criança (p. 11). A visão geral nomeia as telas "Recompensas" ("O que a família pode viver junta") e "Trocas".

## Implementação

1. **Recompensas:** lista, criar, editar e arquivar (nome, ícone, custo em peças).
2. **Trocas:** pedidos pendentes com aprovar e recusar (RPC atômica); histórico com quem decidiu e quando.
3. **Extrato por filho:** ganhos (tarefa, autonomia), gastos (troca) e estornos, com saldo e reservado.
4. **Acompanhamento:** peças do robô por habilidade (estágio e "X de Y vezes por conta própria") e conquistas da criança, sem comparar irmãos.

## Validação

- [ ] Troca "Escolher o filme da sexta" pedida no app e aprovada na web, com débito e extrato corretos
- [ ] Aprovar a mesma troca em duas abas gera um débito só
