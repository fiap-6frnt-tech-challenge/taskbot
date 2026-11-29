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

## Implementação

1. **Recompensas:** lista, criar, editar e arquivar (nome, ícone, custo em peças e se vira selo de família).
2. **Trocas:**
   - o pedido que está aguardando pode ser aprovado, com o dia combinado, ou recusado, sempre por RPC atômica;
   - depois, "marcar como realizada";
   - histórico com quem decidiu e quando.
3. **Extrato por filho:** ganhos (tarefa, com quem confirmou), reservas (trocas aguardando), gastos (trocas), estornos e bônus, com saldo e reservado.
4. **Acompanhamento:** peças do robô por habilidade (estágio e "X de Y vezes por conta própria") e conquistas da criança, sem comparar irmãos.

## Validação

- [ ] Troca "Escolher o filme da sexta" pedida no app e aprovada na web, com débito e extrato corretos
- [ ] Aprovar a mesma troca em duas abas gera um débito só
