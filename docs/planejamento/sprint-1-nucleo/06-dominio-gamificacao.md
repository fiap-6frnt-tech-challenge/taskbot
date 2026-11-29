# S1-06 — Domínio: gamificação, extrato e trocas

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/dominio-gamificacao` |
| **Depende de** | S0-04 |
| **Desbloqueia** | S1-03, S3-04, S3-05, S3-09 |

## Contexto

`applyApproval` soma peças e XP no objeto da criança e grava por cima (ler-modificar-gravar). `robotStage` usa o XP total em 3 estágios, enquanto o Figma pede uma peça por habilidade em 4 estágios.

## Implementação

1. **Regras puras:**
   - peças da tarefa, iguais para qualquer autonomia;
   - pontos de evolução por autonomia (`SKILL_XP_BY_AUTONOMY`), com os valores do ADR-002 (o Figma usa 25, 12 e 6);
   - bônus de constância, se o ADR-002 mantiver;
   - "X de Y vezes por conta própria";
   - estágio de cada peça do robô (Rascunho, Montado, Funcionando, Turbo) e estágio geral do mascote, conforme o ADR-002. Isso substitui `robotStage` e `STAGE_THRESHOLDS` (3 estágios pelo XP total); atualize o teste "Hélice sobe de estágio" em `test/use-cases.test.ts`.
2. **Porta de aprovação atômica:** o caso de uso calcula o efeito (peças, pontos, conquistas) e a porta grava tudo de uma vez com guarda de status; o adaptador em memória imita.
3. **Extrato:** saldo = soma dos lançamentos; saldo disponível = saldo − pedidos pendentes; `getStatement(childId)`.
4. **Conquistas:** avaliação pura das regras do ADR-002 após cada aprovação e cada troca realizada (selo de família); `listAchievements`, `markAchievementSeen` (celebração só uma vez).
5. **Trocas v2:**
   - estados do ADR-002 (aguardando, combinada, realizada, recusada e cancelada);
   - `requestRedemption` idempotente e contra o saldo disponível, e `cancelRedemption`;
   - `decideRedemption` atômica, com o dia combinado;
   - `completeRedemption` marca a troca como realizada;
   - recompensas: `createReward`, `updateReward` e `archiveReward`.
6. **Correções:** `undoApproval` (até 10 min depois da aprovação, sem peças reservadas; prazo pelo `Clock`) e `correctAutonomy` (evolução nunca diminui).

## Validação

- [ ] Cenário D: Luísa (muitas vezes sozinha) evolui a peça de Organização mais que um irmão com muitas tarefas com ajuda
- [ ] Cenário E: duas trocas em sequência com saldo para uma só → a segunda recebe `saldo_insuficiente`, sem débito
- [ ] Nenhuma regra reduz peças ou evolução depois da janela de desfazer
