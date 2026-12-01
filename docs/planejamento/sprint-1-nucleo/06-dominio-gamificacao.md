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

O código de hoje não tem as regras do ADR-002:

- `applyApproval` soma peças e XP no objeto da criança e grava por cima (ler-modificar-gravar).
- `robotStage` usa o XP total, em 3 estágios. O Figma pede uma peça por habilidade, em 4 níveis.
- `requestRedemption` não reserva as peças nem impede um pedido repetido.

As regras estão no [ADR-002](../../adr/0002-gamificacao.md) e em [docs/gamificacao.md](../../gamificacao.md), com os exemplos numéricos G1 a G10, que viram os testes desta task. Os tipos da ocorrência (`xp` e `approvalSeq`) entram no PR de tipos do S1-04. O crédito do Terminei na confirmação automática (`submitTask`, S1-05) usa a mesma regra de aprovação desta task.

## Implementação

1. **Regras puras** (`entities/`):
   - `SKILL_XP_BY_AUTONOMY` com 25, 12 e 6, e `XP_PER_LEVEL = 100`;
   - `pieceLevel(xp, reached)`: o nível pelos pontos, nunca abaixo do maior já alcançado;
   - `mascotStage(levels)`: a média dos níveis das 4 peças, arredondada para baixo;
   - `levelProgress(xp, level)`: o progresso dentro do nível ("85/100"), ou `null` no Nv 4;
   - essas três substituem `RobotStage`, `STAGE_THRESHOLDS`, `robotStage` e `skillLevel`. Atualize o teste "Hélice sobe de estágio" em `test/use-cases.test.ts`;
   - indicador "X de Y vezes por conta própria" por habilidade, nas últimas 4 semanas ([seção 8](../../gamificacao.md#8-indicador-de-domínio));
   - bônus de constância: 5 dias diferentes com tarefa feita na semana (segunda a domingo, no fuso da família), pela data efetiva da ocorrência ([seção 10](../../gamificacao.md#10-bônus-de-constância));
   - `evaluateAchievements`: a avaliação das conquistas depois de Feito, da correção de autonomia e da troca realizada ([seção 9](../../gamificacao.md#9-conquistas)).
2. **Porta de aprovação atômica.**
   - O caso de uso calcula o efeito inteiro: o lançamento de peças, o `xp` da ocorrência, o bônus da semana e as conquistas novas.
   - A porta grava tudo de uma vez, com guarda de status. Ela vale para `approveCompletion`, `approveInBatch` e o Terminei da confirmação automática.
   - O adaptador em memória imita a mesma regra.
3. **Extrato:**
   - `LedgerEntry` com os tipos `tarefa`, `bonus`, `troca` e `estorno`, e a chave `(kind, refId, seq)`;
   - `getBalance(childId)` devolve o saldo (soma do extrato), o reservado (pedidos aguardando) e o disponível;
   - `getStatement(childId, period)` devolve as linhas da [seção 13](../../gamificacao.md#13-extrato-e-histórico), com as reservas e o saldo depois de cada linha;
   - `Child.pieces` e `Child.skillXp` passam a ser leituras: o saldo vem do extrato, e os pontos das ocorrências.
4. **Conquistas:**
   - chaves `nivel:<habilidade>:<n>`, `rara:<peça>` e `selo:<experiência>`, uma vez por criança;
   - `listAchievements(childId)` e `markAchievementSeen(childId, keys)`: a celebração aparece uma vez, e várias conquistas juntas viram uma celebração só;
   - o selo de família vai para todas as crianças da família. As 4 páginas Nv 1 do manual não são gravadas, porque já vêm abertas;
   - "Família em equipe" é P1.
5. **Trocas v2** ([seção 12](../../gamificacao.md#12-trocas)):
   - estados `aguardando`, `combinada`, `realizada`, `recusada` e `cancelada`;
   - `requestRedemption`: a experiência precisa estar ativa e ser da família, e o saldo disponível precisa cobrir o custo. Senão, devolve `saldo_insuficiente`, sem criar nada. Copia o custo. Pedir de novo, com o pedido aguardando, devolve o mesmo pedido;
   - `cancelRedemption`: a criança cancela enquanto o pedido está aguardando. P1: o responsável desmarca uma troca combinada, com estorno;
   - `decideRedemption`: aprovar leva a `combinada`, com o dia combinado opcional, e gera o lançamento `troca`. Recusar leva a `recusada` e libera a reserva. A decisão guarda quem decidiu e quando;
   - `completeRedemption`: leva a `realizada` e dá o selo de família, se a experiência vira selo;
   - recompensas: `createReward`, `updateReward` e `archiveReward`, com título de até 60 caracteres, custo de 1 a 500 e `familySeal`. Os erros de campo usam `dados_invalidos`. Mudar o custo ou arquivar não muda os pedidos que já existem.
6. **Correções** ([seção 11](../../gamificacao.md#11-correções-desfazer-e-corrigir-autonomia)):
   - `undoApproval`:
     - só até 10 minutos depois da aprovação, pelo `Clock`, e só numa aprovação feita por um responsável;
     - a ocorrência volta para `aguardando`, com `xp` 0;
     - entra o estorno das peças e, se a semana cair para 4 dias, do bônus;
     - as conquistas ficam;
     - devolve `acao_nao_permitida` depois do prazo, na confirmação automática ou quando o saldo disponível não cobre o estorno;
   - `correctAutonomy`:
     - as peças não mudam;
     - o `xp` da ocorrência passa a ser o maior valor já creditado;
     - pode dar conquistas, nunca tirar;
     - o histórico guarda o antes e o depois.
7. **Fixtures** (`@taskbot/domain/testing`):
   - Lia passa a ter 90 pontos em Organização, no lugar de 27 na escala antiga. Assim, a aprovação da mochila como "Fez sozinho" sobe a Hélice ao Nv 2, como no roteiro do vídeo;
   - Theo continua com 40 pontos em Estudos;
   - as experiências são "Escolher o filme da sexta" (10), "Cozinhar juntos" (35, vira selo de família) e "Passeio no parque" (50);
   - o saldo inicial (12 e 30 peças) entra no seed como lançamentos de tarefas passadas, sem `ajuste`.
8. **Testes:** um teste por exemplo, de G1 a G10 ([seção 18](../../gamificacao.md#18-exemplos-numéricos)), com os nomes previstos lá, mais os testes previstos nas tabelas de correções e de trocas.

## Validação

- [ ] Os exemplos G1 a G10 são testes e passam no adaptador em memória
- [ ] Cenário D (G2): Lia, com 12 tarefas por conta própria, evolui a Hélice mais que Theo, com 30 tarefas com ajuda, e Theo ganha mais peças
- [ ] Cenário E (G8): duas trocas em sequência com saldo para uma só → a segunda recebe `saldo_insuficiente`, sem débito; pedir de novo devolve o mesmo pedido
- [ ] Nenhuma regra reduz peças ou evolução depois da janela de desfazer, e nenhuma tira conquista (G4 e G6)
- [ ] O saldo disponível nunca fica negativo: desfazer com as peças reservadas devolve `acao_nao_permitida` (G5)
- [ ] Repetir aprovar, desfazer, pedir, decidir ou realizar não repete o efeito ([seção 14](../../gamificacao.md#14-ações-repetidas-conflitos-e-saldo-insuficiente))
