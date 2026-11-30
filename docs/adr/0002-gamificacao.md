# ADR-002 — Gamificação

| | |
| --- | --- |
| **Status** | aceito |
| **Data** | 2026-11-30 |
| **Autor** | Dev 2 (Domínio e área dos pais) |
| **Task** | [S0-04](../planejamento/sprint-0-fundacao/04-adr-gamificacao.md) |
| **Briefing** | p. 3 (motivação interna, consequências lógicas e Montessori), 9 (Meu progresso e loja), 11 (recompensas e acompanhamento), 17 (Cenário C), 19 (Cenário D), 20 (Cenário E), 21 e 22 (o que documentar e como as decisões são avaliadas), 34 (ações repetidas e saldo insuficiente) |

As regras completas estão em [docs/gamificacao.md](../gamificacao.md), com os diagramas, as tabelas e os exemplos numéricos que viram testes no S1-06. Este ADR registra as decisões e o motivo de cada uma.

## Status

**aceito** em 30/11/2026.

- As decisões marcadas com ✅ foram aceitas pelo time em 28/11 ([PLANO](../planejamento/PLANO.md#decisões-adr-resumido)): peças iguais para qualquer autonomia, uma peça do robô por habilidade com 4 estágios, "Desfazer" por 10 minutos e evolução que nunca diminui.
- As demais adotam os números e os textos que o Figma já mostra, como a task recomendava.
- Os [pontos de atenção](#pontos-de-atenção) do fim não mudam as regras. São ajustes de schema (Dev 1) e de texto (Dev 3).

## Contexto

O domínio de hoje mistura as coisas:

- **Uma pontuação só.** `applyApproval` soma peças e XP no objeto da criança e grava por cima, num ler-modificar-gravar (`use-cases/approve-completion.ts`).
- **Escala que não bate com as telas.** O XP vale 3, 2 e 1 por autonomia (`entities/autonomy.ts`). `robotStage` usa o XP total, em 3 estágios com cortes em 30 e 90 (`entities/robot.ts`), e `skillLevel` sobe a cada 10 pontos.
- **Trocas sem reserva.** `requestRedemption` confere o saldo, mas não reserva nada. Dois pedidos seguidos passam, e o segundo só falha na aprovação. Pedir de novo cria outro pedido.
- **Sem histórico.** Não há extrato, conquistas, desfazer nem correção.

O Figma já fixou o modelo:

- uma peça do robô por habilidade, com 4 estágios;
- +25, +12 e +6 por tarefa, conforme a autonomia, e 100 pontos por nível;
- 12 patentes no Ateliê e 16 páginas de manual no Laboratório;
- 3 peças raras e selos de família;
- o "Bônus de constância · 5 dias" (+5) no extrato;
- trocas que passam por Aguardando, Combinado e Realizado.

O briefing pede a estratégia de gamificação documentada e testada (p. 21):

- a relação entre tarefas, habilidades e conquistas;
- o crédito, o uso e a correção dos pontos;
- as trocas;
- a representação por idade;
- o tratamento de repetição, conflito e saldo insuficiente;
- a justificativa.

O avaliador cobra "regras claras e consistentes de crédito, progresso e troca" (p. 22). Os cenários D (p. 19) e E (p. 20) são o roteiro. A restrição de sempre vale aqui também: nada pode punir a criança, e pedir ajuda não pode custar nada (p. 3 e 9).

## Decisão

Usaremos **duas trilhas separadas**:

- **peças**, que contam quantas tarefas foram feitas e pagam as trocas;
- **pontos de evolução**, que pesam a autonomia e fazem subir de estágio a peça do robô de cada habilidade.

As conquistas saem dos marcos dessas trilhas e nunca se perdem.

1. **Peças ✅.** São creditadas quando a ocorrência fica Feito: no Terminei da confirmação automática ou na aprovação do responsável. O valor é a cópia da ocorrência ([ADR-001](./0001-regras-de-tarefas.md)), o mesmo para qualquer autonomia, e cada tarefa vale de 1 a 10 peças. As peças podem ser usadas na hora.
2. **O saldo é a soma do extrato.**
   - Lançamentos: `tarefa` (+), `bonus` (+), `troca` (−) e `estorno` (o oposto do lançamento que ele desfaz).
   - Não há ajuste manual.
   - O **reservado** é a soma dos pedidos aguardando, e o **saldo disponível** é o saldo menos o reservado. Ele nunca fica negativo, e é ele que a criança vê no contador.
3. **Pontos de evolução por autonomia:** +25 por conta própria (`sozinho`), +12 com lembrete e +6 com ajuda.
   - O valor é fixo por tarefa. Não depende das peças, do tempo nem do número de etapas.
   - Os pontos creditados ficam na ocorrência, e os pontos de uma habilidade são a soma das ocorrências feitas dela.
4. **Uma peça do robô por habilidade ✅, em 4 níveis de 100 pontos.** Organização → Hélice, Autocuidado → Braços, Estudos → Antena, Ajudar em casa → Coração do peito.
   - Toda peça começa no Nv 1. O Nv 2 chega com 100 pontos, o Nv 3 com 200 e o Nv 4 com 300.
   - No Ateliê, os níveis são Rascunho, Montado, Funcionando e Turbo. No Laboratório, são Protótipo, Beta, Estável e Avançado.
   - Depois do Nv 4, os pontos continuam contando para o painel.
   - O nível nunca desce: é o maior já alcançado.
5. **Nomes dos níveis.** Cada habilidade tem 4 nomes, tirados do Figma e escritos sem gênero, como "Prepara o material" e "Planeja a semana sem lembrete" ([lista](../gamificacao.md#6-níveis-e-estágios)). O nome descreve a fase. O app não confere o comportamento: o nível vem só dos pontos.
6. **Estágio geral do mascote.** É a média dos níveis das 4 peças, arredondada para baixo, e escolhe uma das variantes 1 a 4 do "Mascote · Estágio". Uma habilidade pouco praticada não trava o robô inteiro. As peças raras ganhas aparecem no robô em qualquer estágio. A variante "4 Turbo com peças raras" é o estágio 4 com as três.
7. **Indicador de domínio:** "X de Y vezes por conta própria", por habilidade, nas últimas 4 semanas.
   - Aparece para os responsáveis (painel e acompanhamento) e no Laboratório ("77% por conta própria"). No Ateliê, não aparece.
   - É um retrato: não dá nem tira peças, pontos ou conquistas.
8. **Conquistas por marcos de nível e autonomia, nunca por velocidade nem por sequência.**
   - **Nível:** chegar ao Nv 2, ao Nv 3 ou ao Nv 4 de uma habilidade. São 12 conquistas: patentes no Ateliê ("4 de 12 patentes") e páginas do manual no Laboratório. A página Nv 1 de cada manual já vem aberta, por isso o manual tem 16 páginas. Os dois modos leem o mesmo dado, então trocar de interface não perde nada.
   - **Peças raras:**
     - Adesivo estrela: a primeira tarefa feita depois de pedir ajuda;
     - Antena dourada: 7 dias, seguidos ou não, com pelo menos uma tarefa feita por conta própria;
     - Óculos aurora: a primeira peça no Nv 4.
   - **Selos de família:** uma experiência marcada "vira selo de família" dá o selo quando a troca é realizada, para todas as crianças da família. "Família em equipe" fica P1.
   - Cada conquista vem uma vez só (chave única), nunca se perde e é celebrada uma vez.
9. **Bônus de constância: +5 peças.**
   - A criança ganha quando tem pelo menos uma tarefa feita em 5 dias diferentes da semana (segunda a domingo, no fuso da família), em qualquer autonomia e sem exigir dias seguidos.
   - Vale uma vez por semana e conta pela data da ocorrência. Assim, uma aprovação atrasada não tira o bônus.
   - A criança não vê contagem regressiva.
10. **Desfazer ✅, em até 10 minutos, só numa aprovação feita por um responsável.**
    - A ocorrência volta para Aguardando confirmação, e um estorno devolve as peças.
    - Os pontos daquela aprovação saem, e o bônus da semana é recalculado.
    - As conquistas ficam, e o nível não desce.
    - O Desfazer só funciona se o saldo disponível cobre o estorno. Senão, e também depois de 10 minutos ou numa confirmação automática, devolve `acao_nao_permitida`.
11. **Corrigir autonomia ✅**, a qualquer momento depois de Feito, inclusive na confirmação automática.
    - As peças não mudam.
    - Os pontos da ocorrência passam a ser o maior valor já creditado nela. Corrigir para cima soma a diferença, e corrigir para baixo não tira nada.
    - A ocorrência guarda a autonomia nova, que entra no indicador. O histórico guarda o antes e o depois.
12. **Toda troca passa por um responsável.** Os estados são `aguardando`, `combinada`, `realizada`, `recusada` e `cancelada`.
    - O pedido reserva as peças.
    - "Combinar data e aprovar" debita, com o dia combinado opcional.
    - "Agora não" recusa e libera a reserva.
    - A criança pode cancelar enquanto o pedido está aguardando.
    - Depois, o responsável marca a troca como realizada.
    - Cancelar uma troca combinada, com estorno, é P1.
13. **Regras do pedido.**
    - A experiência precisa estar ativa e ser da família, e o saldo disponível precisa cobrir o custo. Senão, o domínio devolve `saldo_insuficiente`, nada é criado, e a loja mostra "Faltam 4 peças".
    - O pedido copia o custo.
    - Há um pedido aguardando por criança e experiência. Pedir de novo devolve o mesmo.
    - Cada experiência custa de 1 a 500 peças. Mudar o custo ou arquivar a experiência não afeta os pedidos que já existem.
14. **Ações repetidas e simultâneas têm um efeito só.** O extrato tem uma chave única por efeito, e as RPCs têm guarda de status ([ADR-004](../planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md)).
    - Aprovar duas vezes credita uma vez.
    - Aprovar a mesma troca em duas abas debita uma vez.
    - Se um responsável aprova e outro recusa ao mesmo tempo, vale o primeiro, e o outro vê quem fez e quando.
15. **Representação por idade e por necessidade.**
    - **Ateliê:** robô com uma peça por habilidade, 4 pontos por peça, pasta de patentes e celebração com peça encaixando, faíscas e melodia.
    - **Laboratório:** árvore de habilidades com nível e XP, manual técnico, e só brilho e carimbo.
    - **Pais:** estágio, indicador e extrato.
    - Com baixo estímulo, tudo fica estático e sem som. O modo simples mostra uma coisa por tela. Toda informação tem texto, e nenhuma depende só de cor.
16. **Sem comparação.** Não há ranking nem placar entre irmãos. Cada criança vê só os próprios dados (RLS do [ADR-003](../planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md)). O único marco coletivo é o selo de família, que é da família inteira.

### Contrato proposto para o S1-06 (só tipos)

Os nomes são sugestão e se ajustam na revisão com o Dev 1. Os identificadores seguem o código: `xp` e `SKILL_XP_BY_AUTONOMY` continuam com esses nomes, porque o Laboratório mostra "XP".

```ts
// entities/autonomy.ts
export const SKILL_XP_BY_AUTONOMY: Record<Autonomy, number> = { sozinho: 25, com_lembrete: 12, com_ajuda: 6 };

// entities/robot.ts (substitui RobotStage, STAGE_THRESHOLDS, robotStage e skillLevel)
/** Ateliê: Rascunho, Montado, Funcionando, Turbo · Laboratório: Protótipo, Beta, Estável, Avançado */
export type PieceLevel = 1 | 2 | 3 | 4;
export const XP_PER_LEVEL = 100;
/** Nível pelos pontos, nunca abaixo do maior já alcançado (conquistas de nível). */
export function pieceLevel(xp: number, reached?: PieceLevel): PieceLevel;
/** Média dos níveis das 4 peças, arredondada para baixo. */
export function mascotStage(levels: Record<Skill, PieceLevel>): PieceLevel;
/** Progresso dentro do nível ("85/100 XP"); null no Nv 4. */
export function levelProgress(xp: number, level: PieceLevel): { current: number; goal: number } | null;

// entities/ledger.ts
export type LedgerKind = "tarefa" | "bonus" | "troca" | "estorno";
export interface LedgerEntry {
  id: LedgerEntryId;
  childId: ChildId;
  kind: LedgerKind;
  amount: number; // positivo entra, negativo sai
  refId: string; // ocorrência, semana do bônus ou pedido de troca
  seq: number; // n-ésima aprovação da ocorrência; com kind e refId, forma a chave única
  createdBy?: GuardianId; // vazio quando é o TaskBot (confirmação automática ou bônus)
  createdAt: Date;
}
export interface Balance {
  pieces: number; // soma do extrato
  reserved: number; // pedidos aguardando
  available: number; // pieces − reserved, nunca negativo
}

// entities/achievement.ts
export type RarePiece = "adesivo_estrela" | "antena_dourada" | "oculos_aurora";
export type AchievementKey =
  | `nivel:${Skill}:${2 | 3 | 4}`
  | `rara:${RarePiece}`
  | `selo:${RewardId}`
  | "selo:familia_em_equipe"; // P1
export interface Achievement {
  childId: ChildId;
  key: AchievementKey;
  earnedAt: Date;
  seenAt?: Date; // a celebração aparece uma vez, enquanto está vazio
}

// entities/reward.ts
export interface Reward {
  // ...campos atuais
  familySeal: boolean; // "vira selo de família"
  archivedAt?: Date; // substitui active
}
export type RedemptionStatus = "aguardando" | "combinada" | "realizada" | "recusada" | "cancelada";
export interface Redemption {
  // ...campos atuais, com cost copiado no pedido
  status: RedemptionStatus;
  scheduledFor?: string; // AAAA-MM-DD, o dia combinado
  completedAt?: Date;
  cancelledAt?: Date;
}

// Na TaskOccurrence do ADR-001
//   xp: number;          // pontos creditados: 0 até Feito; o maior valor já creditado
//   approvalSeq: number; // quantas vezes foi aprovada (Desfazer e aprovar de novo)
```

`Child.pieces` e `Child.skillXp` deixam de ser gravados pelos casos de uso e passam a ser leituras: o saldo vem do extrato, e os pontos vêm das ocorrências.

## Alternativas consideradas

| Alternativa | Por que não |
| --- | --- |
| Mais peças para "sozinho" | Mistura quantidade com domínio, e a loja passaria a cobrar de quem pede ajuda. O Figma diz: "As peças da loja são as mesmas em qualquer caso" |
| Uma pontuação só, pelo XP total (como hoje) | No Cenário D, muitas tarefas simples com ajuda pareceriam domínio. O robô de 3 estágios pelo total também esconde qual habilidade cresceu |
| Manter 3, 2 e 1 pontos | A ordem é a mesma, mas as telas já mostram +25, +12, +6 e 100 por nível. Mudar a constante custa menos que refazer o Figma |
| "Com ajuda" valendo 0 ponto | Pedir ajuda viraria perda. No Figma: "Pedir ajuda também conta" |
| Estágio geral pela peça mais baixa | Uma habilidade sem tarefas cadastradas travaria o robô inteiro |
| Estágio geral pela soma dos pontos | É o XP total de novo: uma habilidade muito praticada esconderia as outras |
| Bônus por sequência de dias | Quebrar a sequência vira perda e cobrança (Cenário D). Cinco dias na semana, em qualquer ordem, reconhecem a rotina sem dívida |
| Sem bônus de constância | O Figma já o mostra no extrato. É barato e reconhece a rotina sem tirar nada |
| Contagem "faltam 2 dias para o bônus" para a criança | Vira cobrança. O bônus aparece quando chega |
| Conquista por rapidez | Pressão de tempo. O relógio é só um guia (ADR-001) |
| Desfazer tirando a conquista | A criança pode já ter visto a celebração. No Figma: "Nenhuma conquista se perde" |
| Corrigir para baixo tirando pontos | "A evolução nunca diminui", decisão de 28/11 |
| Correção sem prazo, tirando peças | Descartada em 28/11. A janela de 10 minutos cobre o engano logo depois de aprovar |
| Ajuste manual do saldo pelo responsável | Seria um jeito de tirar peças como castigo, e o extrato deixaria de explicar cada número |
| Debitar no pedido, sem reserva | Cada recusa viraria um estorno, e o extrato ficaria cheio de idas e vindas. A reserva acerta o saldo disponível sem lançamento |
| Conferir o saldo só na aprovação (como hoje) | No Cenário E, os dois pedidos passariam, e o segundo só falharia depois de a criança esperar |
| Troca sem aprovação | A experiência depende do tempo da família. O Figma tem "Combinar data e aprovar" |
| Gravar patentes e páginas separadas por interface | Trocar de interface (aos 11 anos, ou pela escolha do responsável) exigiria converter dados. Gravar o nível alcançado serve às duas |
| Ranking ou comparação entre irmãos | O briefing e o Figma vetam: "sem ranking nem comparação entre irmãos" |

## Consequências

**Positivas**

- O Cenário D sai por construção: as peças contam quantas tarefas, os pontos pesam a autonomia e o indicador mostra o domínio recente.
- Cada número tem uma fonte só. As peças vêm do extrato, os pontos das ocorrências, e os marcos das conquistas.
- A criança nunca vê perda. As peças só saem nas trocas que ela mesma pede (e no Desfazer de um engano, em até 10 minutos). Nível e conquistas nunca descem.
- As regras são as mesmas no Ateliê e no Laboratório, e trocar de interface não perde nada.
- Cada regra tem um exemplo numérico ([G1 a G10](../gamificacao.md#18-exemplos-numéricos)) que vira teste no S1-06.

**Negativas e trade-offs**

- A progressão é rápida: 12 tarefas feitas por conta própria levam uma peça ao Nv 4. Depois disso, restam os pontos no painel e as peças raras. Aceitamos isso no MVP, porque a demonstração precisa mostrar a evolução. Se for rápido demais, só a constante `XP_PER_LEVEL` muda.
- Um Desfazer pode deixar os pontos abaixo do piso de um nível já alcançado. O nível fica, e a barra mostra 0 até os pontos passarem do piso de novo.
- Os pontos ficam por ocorrência, e o total por habilidade é uma soma (view ou coluna atualizada pela mesma RPC).
- Desfazer e aprovar de novo pede um número de aprovação na chave do extrato. Só `unique (kind, ref_id)` não basta.
- O bônus é avaliado em cada aprovação e recalculado no Desfazer, o que traz mais casos de teste.
- O selo de família vai para as crianças que a família tem quando a troca é realizada. Uma criança cadastrada depois não recebe os selos antigos.
- Os nomes dos níveis descrevem a fase da habilidade, mas o app não confere se a criança "planeja a semana sem lembrete".

**Pendências**

- ADR-004: RPCs atômicas para aprovar, desfazer, corrigir, pedir, decidir e realizar troca, e a resposta "Já aprovada por Ana às 18h02".
- P1: o selo "Família em equipe" e o cancelamento de uma troca combinada, com estorno.
- P2: escolher quais peças raras aparecem no robô; contar quantas vezes a família viveu a mesma experiência.
- Figma: os textos da [lista](#pontos-de-atenção).

### Impacto nas próximas tasks

| Task | O que muda |
| --- | --- |
| [S1-01](../planejamento/sprint-1-nucleo/01-migracao-v2.md) | `piece_ledger` sem `ajuste`, com `seq` e `unique (kind, ref_id, seq)`. Na ocorrência, `xp` e `approval_seq`. `achievements.key` como texto. Em `rewards`, `family_seal` e `archived_at`. Em `redemption_status`, `pendente` vira `aguardando`, `aprovado` vira `combinada` e `recusado` vira `recusada`, e entram `realizada` e `cancelada`. Em `redemptions`, `scheduled_for`, `completed_at` e `cancelled_at` |
| [S1-02](../planejamento/sprint-1-nucleo/02-rls-acesso-e-rpcs.md) | `approve_completion` credita peças, pontos, bônus e conquistas numa transação. `undo_approval` confere os 10 minutos e o saldo disponível, e `correct_autonomy` grava o maior valor. `request_redemption` confere o saldo disponível e é idempotente; `cancel_redemption`; `decide_redemption` com o dia combinado; `complete_redemption` dá os selos |
| [S1-06](../planejamento/sprint-1-nucleo/06-dominio-gamificacao.md) | Constantes; `pieceLevel`, `mascotStage` e `levelProgress`; extrato e `Balance`; avaliação das conquistas e do bônus; Desfazer e correção; trocas v2. Nas fixtures: Lia com 90 pontos em Organização (na escala nova, a aprovação da mochila sobe a Hélice) e as experiências "Cozinhar juntos" e "Passeio no parque". Testes G1 a G10 |
| [S2-05](../planejamento/sprint-2-rotina-e-confirmacao/05-web-painel-da-semana.md) | Cartão do robô com o nível de cada peça e "X de Y vezes por conta própria" nas últimas 4 semanas |
| [S2-06](../planejamento/sprint-2-rotina-e-confirmacao/06-web-fila-de-confirmacao.md) | "Desfazer" com o prazo ("até 18h10") e a mensagem quando as peças estão reservadas |
| [S2-07](../planejamento/sprint-2-rotina-e-confirmacao/07-web-tarefas.md) | Campo Peças de 1 a 10 |
| [S3-04](../planejamento/sprint-3-gamificacao-e-preferencias/04-app-loja-de-trocas.md) | Saldo disponível no contador, "Faltam N peças", textos dos estados em "Meus pedidos" e cancelar enquanto o pedido está aguardando |
| [S3-05](../planejamento/sprint-3-gamificacao-e-preferencias/05-web-recompensas-e-trocas.md) | Custo de 1 a 500 e "vira selo de família". "Combinar data e aprovar" e "Agora não". Extrato com reservas, estornos e bônus. "Marcar como realizada" |
| [S3-09](../planejamento/sprint-3-gamificacao-e-preferencias/09-app-oficina-e-conquistas.md) | 4 pontos por peça; patentes numeradas pela ordem em que foram ganhas; manual com as 4 páginas Nv 1 abertas; peças raras e selos; celebração uma vez; "Por conta própria +25" no lugar de "Sozinha +25" |

## Pontos de atenção

Ajustes que não mudam as regras.

**Dev 1 (schema)**

- Tirar `ajuste` do enum do extrato: nenhuma regra usa, e ele abriria um jeito de tirar peças à mão. O saldo inicial das fixtures entra como tarefas passadas.
- A chave única do extrato precisa do número da aprovação (`seq`), para Desfazer e aprovar de novo.
- O total de pontos por habilidade pode ser uma view sobre as ocorrências ou uma coluna atualizada pela RPC. Fica a critério do Dev 1, desde que tenha uma fonte só.
- O selo de família é gravado como conquista de cada criança da família, para cada uma celebrar uma vez.

**Dev 3 (telas e textos)**

- A criança não tem campo de gênero, então os textos para ela precisam ser neutros: "Sozinha +25" vira "Por conta própria +25", "Inventora Lia" vira "Patente de Lia", e os nomes de nível "Lembra sozinho da higiene" e "Faz a parte dele" viram "Lembra da própria higiene" e "Faz a sua parte".
- A peça de Ajudar em casa se chama "Núcleo" na vitrine e "Coração do peito" em Habilidades. A sugestão é usar "Coração do peito" nos dois.
- Os títulos das 12 patentes são [sugestões](../gamificacao.md#catálogo-das-patentes) para revisar.
- "2/4 módulos estáveis", no Laboratório, conta as peças no Nv 3 ou acima.
- O exemplo do extrato "foto aprovada por Ana" é do nível "Enviar foto", que é P2.

## Referências

- Briefing: p. 3 (motivação interna, consequências lógicas e Montessori), p. 9 (Meu progresso, loja e "sem penalizar a criança por pedir ajuda"), p. 11 (recompensas e acompanhamento), p. 17 (Cenário C: corrigir uma aprovação), p. 19 (Cenário D), p. 20 (Cenário E), p. 21 e 22 (o que documentar e como as decisões são avaliadas) e p. 34 (ações repetidas e saldo insuficiente).
- Figma: [Conquistas](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=12-693) (patente, manual técnico, peça rara, selo de família, contador de peças e vitrine), [Marca e mascote](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=4-2) ("Mascote · Estágio"), [Minha oficina](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=83-2760), [Habilidades](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=83-3245), [Loja e Meus pedidos](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=83-3842), [Recompensas](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=85-4997) e [Trocas e extrato](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=86-4626).
- Código: `packages/domain/src/entities/autonomy.ts`, `entities/robot.ts`, `entities/reward.ts`, `use-cases/approve-completion.ts`, `use-cases/redemptions.ts` e `supabase/migrations/20261128000000_init.sql`.
- Plano: [Gamificação](../planejamento/PLANO.md#gamificação) e [O que o Figma completo acrescenta](../planejamento/PLANO.md#o-que-o-figma-completo-acrescenta).
