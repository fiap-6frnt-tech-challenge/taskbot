# Gamificação

> Versão final (S4-05). Descreve o que está implementado; o que não está fica na [seção 19](#19-limitações-conhecidas). A decisão e as alternativas estão no [ADR-002](./adr/0002-gamificacao.md).

Este documento descreve como a criança ganha peças, como as habilidades evoluem, quando uma conquista aparece e como funcionam as trocas. Cada regra tem um exemplo numérico ([seção 18](#18-exemplos-numéricos)) e aponta para o teste que a comprova: o texto do link é o nome do teste, para procurar no arquivo. As regras dos estados da tarefa estão nas [regras de tarefas](./regras-de-tarefas.md).

**Em resumo**

- São duas trilhas. As peças contam quantas tarefas a criança fez e pagam as trocas. Os pontos de evolução contam como ela fez: quanto mais autonomia, mais a peça do robô cresce.
- Nada regride. As peças só saem nas trocas que a criança pede (e no Desfazer de um engano do responsável, em até 10 minutos). Nível e conquistas nunca descem.
- Pedir ajuda também conta: vale as mesmas peças, soma pontos e ainda dá uma peça rara.
- Não há ranking, comparação entre irmãos, sequência que se quebra nem bônus por rapidez.
- Repetir uma ação não repete o efeito.

**Onde está cada item que o briefing pede (p. 21)**

| O briefing pede | Seção |
| --- | --- |
| Relação entre tarefas, habilidades e conquistas, e como a evolução acontece | [2](#2-como-a-evolução-acontece), [3](#3-tarefas-habilidades-e-peças-do-robô), [6](#6-níveis-e-estágios) e [9](#9-conquistas) |
| Pontuação: momento do crédito, condições de uso e correções | [4](#4-peças), [5](#5-pontos-de-evolução) e [11](#11-correções-desfazer-e-corrigir-autonomia) |
| Trocas: solicitação, validação, aprovação e histórico | [12](#12-trocas) e [13](#13-extrato-e-histórico) |
| Representação visual adequada à idade e às necessidades | [15](#15-representação-por-idade-e-por-necessidade) |
| Operações repetidas, conflitos e saldo insuficiente | [14](#14-ações-repetidas-conflitos-e-saldo-insuficiente) |
| Justificativa de motivação e autonomia, sem penalizar pedidos de ajuda | [16](#16-motivação-e-autonomia) |

## 1. Vocabulário

| Termo | O que é | No código |
| --- | --- | --- |
| Peças | A moeda da loja de trocas. Cada tarefa feita dá as peças dela | `LedgerEntry` (extrato) |
| Extrato | A lista de lançamentos de peças: tarefa, bônus, troca e estorno | `piece_ledger` |
| Saldo | A soma do extrato | `Balance.pieces` |
| Reservado | As peças dos pedidos de troca que estão aguardando | `Balance.reserved` |
| Saldo disponível | Saldo menos reservado. É o que a criança pode usar e o que o contador mostra | `Balance.available` |
| Pontos de evolução | Os pontos que fazem a peça do robô crescer. Dependem da autonomia. O Laboratório chama de XP | `xp` |
| Habilidade | Estudos, Organização, Autocuidado ou Ajudar em casa. É a categoria da tarefa | `Skill` |
| Peça do robô | A parte do robô ligada a uma habilidade: Hélice, Braços, Antena ou Coração do peito | — |
| Nível | Nv 1 a Nv 4 de uma peça. No Ateliê, cada nível é um estágio (Rascunho, Montado, Funcionando, Turbo) | `PieceLevel` |
| Estágio geral | O estágio do mascote inteiro, calculado pelos níveis das 4 peças | `mascotStage` |
| Conquista | Marco que nunca se perde: patente ou página do manual (nível), peça rara ou selo de família | `Achievement` |
| Experiência | O que a família oferece na loja, com nome e custo em peças. Pode "virar selo de família" | `Reward` |
| Pedido de troca | A criança pede uma experiência. Passa por aguardando, combinada e realizada | `Redemption` |

## 2. Como a evolução acontece

Toda tarefa feita alimenta as duas trilhas ao mesmo tempo. As peças são iguais em qualquer autonomia, e os pontos dependem dela.

```mermaid
flowchart LR
  T["Tarefa feita<br/>(Feito)"] --> P["Peças da tarefa<br/>iguais em qualquer autonomia"]
  T --> X["Pontos da habilidade<br/>+25 · +12 · +6"]
  P --> S["Saldo disponível"]
  S --> L["Loja de trocas"]
  L --> F["Selo de família<br/>(troca realizada)"]
  X --> N["Nível da peça do robô<br/>a cada 100 pontos"]
  N --> C["Patentes e páginas do manual"]
  N --> M["Estágio geral do mascote"]
  T --> R["Peças raras e<br/>bônus de constância"]
```

## 3. Tarefas, habilidades e peças do robô

- Cada tarefa desenvolve uma habilidade, escolhida pelo responsável no campo "Categoria" ([regras de tarefas, seção 7](./regras-de-tarefas.md#7-tarefa-campos-e-atribuição)).
- A ocorrência copia a habilidade no primeiro registro. Por isso, mudar a categoria de uma tarefa não muda os dias que já passaram.
- No "Eu escolho", as 3 opções têm a mesma habilidade. No Figma: "Qualquer uma vale as mesmas peças e faz o Coração do peito crescer."

| Habilidade | Valor | Peça do robô | Cor no Figma |
| --- | --- | --- | --- |
| Organização | `organizacao` | Hélice | habilidade/organização |
| Autocuidado | `autocuidado` | Braços | habilidade/autocuidado |
| Estudos | `estudos` | Antena | habilidade/estudos |
| Ajudar em casa | `casa` | Coração do peito | habilidade/casa |

## 4. Peças

- **Valor:** de 1 a 10 por tarefa, um número inteiro definido pelo responsável. A ocorrência copia o valor no primeiro registro ([ADR-001](./adr/0001-regras-de-tarefas.md)).
- **Crédito:** quando a ocorrência fica Feito. Na confirmação automática, isso acontece no Terminei; em "Responsável confirma", na aprovação. Gera um lançamento `tarefa` no extrato, com quem confirmou ou "automática".
- **Igual em qualquer autonomia:** "Com ajuda" vale as mesmas peças de "por conta própria".
- **Uso:** imediato. As peças creditadas entram no saldo disponível na hora.
- **Nada tira peças como castigo.** Não realizada, "Hoje não", "Revisar juntos", pedir ajuda e o fim do relógio não mexem no saldo. As peças só saem:
  - numa troca pedida pela criança e aprovada por um responsável;
  - no estorno do Desfazer, em até 10 minutos ([seção 11](#11-correções-desfazer-e-corrigir-autonomia)).
- **Sem ajuste manual.** O responsável não soma nem tira peças à mão.
- **Saldo disponível nunca negativo.** Toda regra que tira peças confere antes se o saldo disponível cobre o valor.

## 5. Pontos de evolução

| Autonomia | Valor | Pontos | Texto para a criança (Ateliê) |
| --- | --- | --- | --- |
| Por conta própria | `sozinho` | +25 | "Por conta própria +25" |
| Com lembrete | `com_lembrete` | +12 | "Com lembrete +12" |
| Com ajuda | `com_ajuda` | +6 | "Com ajuda +6" |

- **Quem define a autonomia:**
  - na confirmação automática, o domínio, com `sozinho`, ou `com_ajuda` se a criança pediu ajuda;
  - em "Responsável confirma", o responsável, com a opção já marcada ("Com ajuda" se a criança pediu ajuda; "Fez sozinho" nos outros casos).
- **Valor fixo por tarefa.** Não depende das peças, do tempo gasto, do horário nem do número de etapas. Assim, dar mais peças a uma tarefa não infla o domínio.
- **Onde ficam:** os pontos creditados ficam na ocorrência (`xp`). Os pontos de uma habilidade são a soma das ocorrências feitas dela.
- **Nunca negativos:** "com ajuda" sempre soma. No Figma: "Nenhuma conquista se perde. Pedir ajuda também conta."

**Testes:** ["as peças são as mesmas em qualquer autonomia, e os pontos valem 25, 12 e 6"](../packages/domain/test/gamificacao.test.ts) · ["as peças são as mesmas em qualquer autonomia: 'Com ajuda' dá 3 peças, Organização 96 e nenhuma patente"](../packages/domain/test/aprovacao.test.ts).

## 6. Níveis e estágios

Cada peça do robô tem 4 níveis, de 100 pontos cada. Toda peça começa no Nv 1.

| Nível | Pontos da habilidade | Ateliê | Laboratório | Na vitrine |
| --- | --- | --- | --- | --- |
| Nv 1 | 0 a 99 | Rascunho (tracejado) | Protótipo | 1 de 4 pontos |
| Nv 2 | 100 a 199 | Montado (branco) | Beta | 2 de 4 pontos |
| Nv 3 | 200 a 299 | Funcionando (colorido) | Estável | 3 de 4 pontos |
| Nv 4 | 300 ou mais | Turbo (núcleo e faísca ciano) | Avançado | 4 de 4 pontos |

- **Progresso:** abaixo do Nv 4, a barra mostra os pontos dentro do nível, de 0 a 100. Por exemplo, 285 pontos aparecem como "Nv 4 · em progresso · 85/100 XP" no Laboratório. No Nv 4, a barra some, e os pontos continuam contando para o painel dos pais.
- **Nunca desce:** o nível é o maior já alcançado. Ele só fica acima dos pontos depois de um Desfazer ([seção 11](#11-correções-desfazer-e-corrigir-autonomia)). Nesse caso, a barra mostra 0 até os pontos passarem do piso do nível de novo.
- **Nomes dos níveis:** cada habilidade tem 4 nomes, os do Figma (tela Habilidades), escritos sem gênero. O nome descreve a fase da habilidade. O app não confere o comportamento: o nível vem só dos pontos.

| Habilidade · peça | Nv 1 | Nv 2 | Nv 3 | Nv 4 |
| --- | --- | --- | --- | --- |
| Organização · Hélice | Arruma o próprio espaço | Prepara o material | Planeja a semana sem lembrete | Organiza a agenda escolar |
| Autocuidado · Braços | Lembra da própria higiene | Cuida da própria rotina | Ajusta o horário de dormir | Autonomia total |
| Estudos · Antena | Estuda com lembrete | Faz blocos de estudo | Revisa antes da prova | Planeja os estudos |
| Ajudar em casa · Coração do peito | Ajuda quando pedem | Faz a sua parte | Percebe o que precisa | Cuida da casa junto |

**Testes:** ["a peça sobe de nível a cada 100 pontos"](../packages/domain/test/gamificacao.test.ts) · ["o nível nunca desce: fica no maior já alcançado"](../packages/domain/test/gamificacao.test.ts) · ["a barra mostra o progresso dentro do nível e some no Nv 4"](../packages/domain/test/gamificacao.test.ts).

## 7. Estágio geral do mascote

O estágio geral é a média dos níveis das 4 peças, arredondada para baixo. Ele escolhe a variante 1 a 4 do componente "Mascote · Estágio".

| Níveis das peças (Hélice, Braços, Antena, Coração) | Média | Estágio geral |
| --- | --- | --- |
| 1, 1, 1, 1 (início) | 1 | 1 · Rascunho |
| 2, 1, 1, 1 | 1,25 | 1 · Rascunho |
| 4, 3, 2, 3 (Lia no Figma) | 3 | 3 · Funcionando |
| 4, 4, 4, 1 | 3,25 | 3 · Funcionando |
| 4, 4, 4, 4 | 4 | 4 · Turbo |

- Uma habilidade pouco praticada não trava o robô inteiro, e uma habilidade muito praticada não esconde as outras.
- As peças raras ganhas aparecem no robô em qualquer estágio. A variante "4 Turbo com peças raras" do Figma é o estágio 4 com as três. A criança não escolhe quais aparecem.
- A cor e o nome do robô são personalização e não mudam nenhuma regra.

**Testes:** ["o estágio geral é a média dos níveis das 4 peças, arredondada para baixo"](../packages/domain/test/gamificacao.test.ts).

## 8. Indicador de domínio

"X de Y vezes por conta própria", por habilidade:

- **Y:** as ocorrências feitas da habilidade nas últimas 4 semanas (28 dias, contando hoje).
- **X:** quantas delas estão com autonomia `sozinho`, já com as correções.
- Sem nenhuma ocorrência no período, aparece "Ainda sem tarefas nas últimas 4 semanas", e não "0 de 0".

Onde aparece:

- **Painel da semana e acompanhamento**, para os responsáveis.
- **Laboratório**, na tela Habilidades. "77% por conta própria" soma as 4 habilidades, e "2/4 módulos estáveis" conta as peças no Nv 3 ou acima.
- No Ateliê, não aparece.

É um retrato, não um placar. O indicador sobe e desce com a autonomia recente, mas não dá nem tira peças, pontos ou conquistas. Nenhum texto o compara com a semana anterior.

**Testes:** ["conta as últimas 4 semanas, contando hoje, já com as correções"](../packages/domain/test/gamificacao.test.ts) · ["sem tarefas no período, não mostra 0 de 0"](../packages/domain/test/gamificacao.test.ts).

## 9. Conquistas

Regras que valem para todas:

- **Uma vez só.** Cada conquista tem uma chave, única por criança.
- **Nunca se perde.** Nem Desfazer, nem correção, nem troca de interface tiram uma conquista.
- **Celebrada uma vez.** Ao abrir o Meu dia do app depois de uma conquista nova, a criança vê a celebração, e `markAchievementSeen` grava que ela viu. Se chegam várias juntas, a celebração é uma só, com a lista.
- **Nada de velocidade nem de sequência.** Nenhuma conquista depende de rapidez, de dias seguidos ou de comparação com outra criança.
- **Bloqueada não é castigo.** A conquista bloqueada aparece com contorno tracejado e cadeado, sem cinza punitivo. A patente bloqueada diz "Patente secreta · Continue montando seu robô".
- **Quando o domínio avalia:** quando uma ocorrência fica Feito, quando a autonomia é corrigida e quando uma troca é realizada.

| Conquista | Chave | Critério | Ateliê | Laboratório | Situação |
| --- | --- | --- | --- | --- | --- |
| Nível (12) | `nivel:<habilidade>:<2, 3 ou 4>` | A peça chega ao nível pela primeira vez | Patente de inventor | Página do manual técnico | Implementada |
| Primeira página do manual (4) | não é gravada | Vem aberta: é o Nv 1 de cada habilidade | — | Página do manual técnico | Implementada |
| Adesivo estrela | `rara:adesivo_estrela` | A primeira tarefa feita depois de pedir ajuda ("Pediu ajuda e terminou a tarefa") | Peça rara | Peça rara | Implementada |
| Antena dourada | `rara:antena_dourada` | 7 dias, seguidos ou não, com pelo menos uma tarefa feita por conta própria | Peça rara | Peça rara | Implementada |
| Óculos aurora | `rara:oculos_aurora` | A primeira peça no Nv 4 ("Primeira peça no nível máximo") | Peça rara | Peça rara | Implementada |
| Selo da experiência | `selo:<experiência>` | Troca realizada de uma experiência marcada "vira selo de família" | Selo de família | Selo de família | Implementada |
| Família em equipe | `selo:familia_em_equipe` | Na mesma semana, todas as crianças da família fizeram pelo menos uma tarefa de Ajudar em casa | Selo de família | Selo de família | Não implementada ([seção 19](#19-limitações-conhecidas)) |

**Patentes (Ateliê).** São 12: o Nv 2, o Nv 3 e o Nv 4 de cada peça ("4 de 12 patentes"). O número da patente é a ordem em que a criança a ganhou: "Patente Nº 001" é a primeira. A patente diz "Patente de Lia · 12/11".

**Manual técnico (Laboratório).** São 16 páginas, 4 por habilidade. A página Nv 1 vem aberta, e as outras abrem com o nível. Uma criança nova vê "4 de 16 páginas". A página leva o nome do nível, como "Manual · Organização · Nv 2 · Prepara o material".

**Troca de interface.** Patente e página são duas formas de mostrar a mesma conquista de nível. Quando a interface muda (aos 11 anos, ou porque o responsável fixou outra), as patentes viram páginas, e nada se perde.

**Selos de família.**

- O responsável marca "vira selo de família" no cadastro da experiência. O padrão é desligado. A sugestão é ligar nas experiências vividas juntos, como "Cozinhar juntos" e "Montar um kit de robótica juntos".
- O selo vai para todas as crianças da família quando a troca é realizada, e cada uma celebra uma vez.
- A mesma experiência realizada de novo não repete o selo.
- O "Semana de combinados" do Figma não vira regra do sistema, porque não há evento que o app consiga medir. A família pode cadastrá-lo como experiência que vira selo.

**Testes:** ["a Antena dourada chega no 7º dia com tarefa feita por conta própria, seguidos ou não"](../packages/domain/test/gamificacao.test.ts) · ["nenhuma regra tira conquista: abaixo do piso, o nível ganho continua"](../packages/domain/test/gamificacao.test.ts) · ["numera só as patentes, pela ordem em que foram ganhas, e diz o selo de cada experiência"](../packages/domain/test/oficina.test.ts).

### Catálogo das patentes

| Peça | Nv 2 · Montado | Nv 3 · Funcionando | Nv 4 · Turbo |
| --- | --- | --- | --- |
| Hélice (Organização) | Hélice de arrumar | Hélice que gira sozinha | Hélice turbo de planejar |
| Braços (Autocuidado) | Braços de rotina da manhã | Braços de cuidar de si | Braços turbo de autonomia |
| Antena (Estudos) | Antena de estudar | Antena de foco | Antena turbo de planejar |
| Coração do peito (Ajudar em casa) | Coração que ajuda | Coração que percebe | Coração turbo da casa |

## 10. Bônus de constância

- **Valor:** +5 peças, num lançamento `bonus` do TaskBot: "Bônus de constância · 5 dias".
- **Critério:** pelo menos uma tarefa feita em 5 dias diferentes da mesma semana (segunda a domingo, no fuso da família), seguidos ou não, em qualquer autonomia.
- **Uma vez por semana.** O sexto e o sétimo dia não dão outro bônus.
- **Pela data da ocorrência.** Vale a data efetiva da ocorrência, e não a da aprovação. Se o responsável aprova na segunda a mochila de sexta, a sexta conta para a semana anterior, e o bônus daquela semana chega na segunda.
- **Sem cobrança.** A criança não vê contagem nem "faltam 2 dias". O bônus aparece quando chega, com a mensagem "Bônus de constância: +5 peças", no app. Uma semana com 4 dias não mostra nada.
- **No Desfazer**, o bônus da semana é recalculado. Se a semana ainda tem 5 dias com tarefa feita, ele fica. Se não tem, sai num estorno.

## 11. Correções: Desfazer e Corrigir autonomia

O Cenário C (p. 17) pergunta se dá para corrigir uma aprovação. As regras têm duas ferramentas, uma para cada tipo de engano. **"Corrigir autonomia" ainda não tem tela**: funciona no domínio e no banco, com testes, mas só "Desfazer" aparece para o responsável ([seção 19](#19-limitações-conhecidas)).

| | Desfazer | Corrigir autonomia |
| --- | --- | --- |
| Para quê | O responsável aprovou a tarefa errada | A tarefa está certa, mas a autonomia não |
| Quem | Qualquer responsável da família | Qualquer responsável da família |
| Quando | Até 10 minutos depois da aprovação, pelo `Clock`, e só numa aprovação feita por um responsável | A qualquer momento depois de Feito, inclusive na confirmação automática |
| Ocorrência | Volta para Aguardando confirmação e para a fila | Continua Feito, com a autonomia nova |
| Peças | Estorno do valor da tarefa e, se a semana cair para 4 dias, do bônus | Não mudam |
| Pontos | Saem os pontos daquela aprovação | Passam a ser o maior valor já creditado na ocorrência: sobem a diferença, nunca descem |
| Nível e conquistas | Ficam | Podem ser ganhos, nunca perdidos |
| Bloqueio | `acao_nao_permitida` depois de 10 minutos, na confirmação automática ou quando o saldo disponível não cobre o estorno (as peças já estão reservadas num pedido) | — |
| Para a criança | A tarefa volta a "Aguardando confirmação", com o carimbo Enviado, sem mensagem de perda | Nada muda na tela, a não ser que uma conquista nova apareça |
| Histórico | "Desfeita por Ana às 18h07" e a linha de estorno no extrato | O antes e o depois da autonomia, com quem corrigiu |

**Textos para o responsável**

- Em "Aprovadas hoje": "Desfazer · até 18h10". Depois do prazo, o botão some.
- Peças reservadas: "Arrumar a mochila: as peças dela estão reservadas num pedido de troca, então a aprovação fica."

Depois de um Desfazer, a ocorrência pode ser aprovada de novo, inclusive com outra autonomia. A nova aprovação gera lançamentos novos, porque a chave do extrato leva o número da aprovação.

**Testes:** ["desfazer em até 10 minutos devolve à fila e estorna; desfazer não tira conquista"](../packages/domain/test/aprovacao.test.ts) · ["C07 · Desfazer: com as peças reservadas não desfaz; duas vezes, um estorno; aprovar de novo usa seq 2; depois de 10 minutos, não desfaz"](../packages/supabase-adapter/test/integracao/repeticao.test.ts) · ["C08 · corrigir para baixo não tira pontos, e corrigir duas vezes para cima soma uma vez"](../packages/supabase-adapter/test/integracao/repeticao.test.ts).

## 12. Trocas

```mermaid
stateDiagram-v2
  [*] --> aguardando: R01 · criança pede (reserva as peças)
  aguardando --> combinada: R02 · responsável combina e aprova (débito)
  aguardando --> recusada: R03 · responsável escolhe Agora não
  aguardando --> cancelada: R04 · criança cancela
  combinada --> realizada: R05 · responsável marca como realizada
  realizada --> [*]
  recusada --> [*]
  cancelada --> [*]
```

| # | De → Para | Ator | Na tela | Caso de uso | Efeito no saldo | Teste |
| --- | --- | --- | --- | --- | --- | --- |
| R01 | → Aguardando | criança | Pedir troca | `requestRedemption` | Reserva o custo: o saldo disponível cai | ["pedir reserva as peças e avisa os responsáveis"](../packages/domain/test/gamificacao.test.ts) |
| R02 | Aguardando → Combinada | responsável | Combinar data e aprovar | `decideRedemption` | Lançamento `troca` com o custo negativo; a reserva sai | ["aprovar debita uma vez, com o dia combinado"](../packages/domain/test/gamificacao.test.ts) |
| R03 | Aguardando → Recusada | responsável | Agora não | `decideRedemption` | A reserva sai, e nada é debitado | ["recusar libera a reserva"](../packages/domain/test/gamificacao.test.ts) |
| R04 | Aguardando → Cancelada | criança | Cancelar pedido | `cancelRedemption` | A reserva sai | ["cancelar libera a reserva"](../packages/domain/test/gamificacao.test.ts) · ["a criança só cancela o próprio pedido, e só enquanto ele aguarda"](../packages/domain/test/gamificacao.test.ts) |
| R05 | Combinada → Realizada | responsável | Marcar como realizada | `completeRedemption` | Nenhum. Dá o selo, se a experiência vira selo de família | ["realizar só depois de combinada"](../packages/domain/test/gamificacao.test.ts) · ["realizar dá o selo para as crianças da família"](../packages/domain/test/gamificacao.test.ts) |

Na troca combinada, o responsável pode mudar o dia sem mudar o estado (["mudar o dia combinado não muda o estado nem o saldo; só vale na troca combinada"](../packages/domain/test/gamificacao.test.ts)). Uma troca combinada não pode ser desmarcada ([seção 19](#19-limitações-conhecidas)).

**Experiência**

- Título de até 60 caracteres, ícone, custo de 1 a 500 peças e "vira selo de família".
- Arquivar tira a experiência da loja. Nada é apagado, e o histórico continua.
- O texto do Figma orienta a família: "Prefira experiências juntos a objetos."

**Pedido**

- A experiência precisa estar ativa e ser da família da criança. Senão, o domínio devolve `nao_encontrado`.
- O saldo disponível precisa cobrir o custo. Senão, o domínio devolve `saldo_insuficiente`, nada é criado, e o botão mostra "Faltam 4 peças".
- O pedido copia o custo. Mudar o custo ou arquivar a experiência não muda os pedidos que já existem, e eles continuam podendo ser decididos.
- Há um pedido aguardando por criança e experiência: pedir de novo devolve o mesmo pedido. Pedidos de experiências diferentes são livres, e o saldo disponível é o limite.
- O pedido aguardando não expira, porque a criança já fez a parte dela. Ele avisa os responsáveis ("Lia quer trocar 50 peças por 'Passeio no parque'") e aparece no contador de Trocas.

**Decisão**

- Qualquer responsável da família decide, uma vez só. O dia combinado é opcional ("Aprovada · combinar dia").
- A decisão guarda quem decidiu e quando.

**Textos para a criança** (a loja fica no app)

| Estado | Texto |
| --- | --- |
| Aguardando | "Pedido enviado. As peças ficam guardadas até seu responsável responder." |
| Combinada | "✓ Aprovada · combinar dia" ou "Combinado para sáb, 28" (Figma) |
| Realizada | "★ Realizada" (Figma) |
| Recusada | "Agora não. As peças estão livres de novo para outra troca." |
| Cancelada | "Pedido cancelado. As peças estão livres de novo." |
| Saldo insuficiente | "Faltam 4 peças" (Figma), com o botão desabilitado |

## 13. Extrato e histórico

O extrato fica em "Trocas e extrato", na área dos pais, por criança e por período ("Esta semana"). Cada linha mostra o valor e o saldo depois dela, como no Figma.

| Linha | Quando aparece | Valor | Texto | Quem fez |
| --- | --- | --- | --- | --- |
| Tarefa | A ocorrência fica Feito | + peças da tarefa | "Arrumar a mochila · confirmada por Rafael" ou "Escovar os dentes · automática" | Responsável ou TaskBot |
| Bônus | O 5º dia da semana com tarefa feita | +5 | "Bônus de constância · 5 dias" | TaskBot |
| Reserva | Pedido aguardando | − custo, só no saldo disponível | "Reserva: Passeio no parque · aguardando" | Criança |
| Troca | Pedido combinado | − custo | "Troca: Escolher o filme da sexta · combinada" e, depois, "realizada" | Responsável |
| Estorno | Desfazer | O oposto do lançamento desfeito | "Estorno: Arrumar a mochila · desfeita por Ana" | Responsável |

- A reserva não é um lançamento: ela vem dos pedidos aguardando. Quando o pedido é decidido, a linha vira troca (combinada) ou sai do extrato (recusada ou cancelada) e fica só em "Pedidos".
- "Pedidos de Lia" lista todos os pedidos com o estado, quem decidiu e quando.
- A criança vê o saldo disponível no contador de peças e os próprios pedidos em "Meus pedidos". O extrato completo é dos responsáveis.
- O histórico da família registra quem aprovou, desfez, corrigiu e decidiu cada troca.

**Testes:** ["mostra tarefas, reservas e trocas no período, com o saldo depois de cada linha"](../packages/domain/test/gamificacao.test.ts) · ["o período segue o fuso da família, não o do servidor"](../packages/domain/test/gamificacao.test.ts).

## 14. Ações repetidas, conflitos e saldo insuficiente

A atomicidade fica nas RPCs do [ADR-004](./adr/0004-consistencia.md). O adaptador em memória segue a mesma regra. Repetir a ação devolve o estado atual. Uma ação que o estado não permite devolve `status_invalido`, com quem fez a outra ação e quando.

| Situação | Resultado | Como garantimos | Teste |
| --- | --- | --- | --- |
| Dois toques em Aprovar, ou Ana e Caio aprovam juntos | Um crédito de peças e pontos. Quem chega depois vê "já aprovada por Ana às 18h02" | Guarda de status e chave única `(tarefa, ocorrência, aprovação)` no extrato | ["C02 · Ana e Caio aprovam juntos: um lançamento e um crédito de pontos; o segundo recebe status_invalido com por e em"](../packages/supabase-adapter/test/integracao/concorrencia.test.ts) |
| Lote com um item já aprovado | Os outros são aprovados, e o item aparece como já aprovado | Lote numa transação, com guarda por item | ["C05 · lote com um item já aprovado por Caio: os outros são aprovados, e ele volta em ja_decididas"](../packages/supabase-adapter/test/integracao/concorrencia.test.ts) |
| Dois toques em Desfazer | Um estorno | Guarda de status (Feito → Aguardando) e chave única do estorno | ["dois toques em Desfazer estornam uma vez; outro responsável recebe status_invalido"](../packages/domain/test/aprovacao.test.ts) |
| Corrigir duas vezes para a mesma autonomia | Nada muda | Os pontos são o maior valor já creditado | ["C08 · corrigir para baixo não tira pontos, e corrigir duas vezes para cima soma uma vez"](../packages/supabase-adapter/test/integracao/repeticao.test.ts) |
| Pedir a mesma troca duas vezes | Um pedido. O segundo toque devolve o mesmo | `unique (child_id, reward_id) where status = 'aguardando'` | ["C09 · pedir a mesma troca duas vezes em paralelo: um pedido"](../packages/supabase-adapter/test/integracao/concorrencia.test.ts) |
| Dois pedidos diferentes sem saldo para os dois (Cenário E) | O segundo recebe `saldo_insuficiente`. Nada é criado nem debitado | O saldo disponível é conferido na mesma transação, com as operações de cada criança em fila | ["C10 · Cenário E: duas trocas em paralelo que somam mais que o saldo; uma entra, a outra recebe saldo_insuficiente"](../packages/supabase-adapter/test/integracao/concorrencia.test.ts) · ["pedir troca sem peças suficientes não debita nada"](../apps/web/e2e/excecoes.e2e.ts) |
| Aprovar a mesma troca em duas abas | Um débito | Guarda de status e chave única `(troca, pedido)` | ["C11 · Ana e Caio aprovam a mesma troca em paralelo: um débito"](../packages/supabase-adapter/test/integracao/concorrencia.test.ts) |
| Aprovar e recusar ao mesmo tempo | Vale a primeira. A outra recebe `status_invalido`, com quem e quando | A mesma guarda de status | ["C11 · aprovar e recusar ao mesmo tempo: vale um"](../packages/supabase-adapter/test/integracao/concorrencia.test.ts) |
| A criança cancela enquanto o responsável aprova | Vale a primeira | A mesma guarda de status | Sem teste em paralelo; a guarda é a mesma do C11 |
| Marcar como realizada duas vezes | Um selo | Guarda de status e `unique (child_id, key)` nas conquistas | ["C12 · marcar como realizada duas vezes: um selo para cada criança da família"](../packages/supabase-adapter/test/integracao/repeticao.test.ts) |
| Duas aprovações ao mesmo tempo chegam à mesma conquista | Uma conquista e uma celebração | `unique (child_id, key)` | ["C06 · duas aprovações em paralelo que passam dos 100 pontos: uma conquista"](../packages/supabase-adapter/test/integracao/concorrencia.test.ts) |
| Duas aprovações ao mesmo tempo completam o 5º dia | Um bônus | Chave única `(bonus, criança e semana, número)` | ["C06 · duas aprovações em paralelo que completam o 5º dia da semana: um bônus"](../packages/supabase-adapter/test/integracao/concorrencia.test.ts) |
| Desfazer com as peças reservadas | `acao_nao_permitida`, e nada muda | O saldo disponível é conferido na transação | ["desfazer não deixa o saldo disponível negativo"](../packages/domain/test/aprovacao.test.ts) |

## 15. Representação por idade e por necessidade

| | Ateliê (6 a 10 anos) | Laboratório (11 a 18 anos) | Responsáveis |
| --- | --- | --- | --- |
| Tela | Minha oficina | Habilidades | Painel da semana, Trocas e extrato |
| Robô | O robô montado, com nome e cor ("Faísca, o robô da Lia") | A "unidade" do Theo ("Unidade K-7") | Cartão do robô por criança |
| Peças do robô | Nome do estágio e 4 pontos ("Hélice · Organização · Turbo") | Nível e nome ("Nv 3 · Estável"), barra "85/100 XP" | Nível e "X de Y vezes por conta própria" |
| Conquistas | Pasta de patentes, peças raras e selos de família | Manual técnico, peças raras e selos de família | Conquistas da criança, sem comparar irmãos |
| Números | Peças e "Por conta própria +25 · Com lembrete +12 · Com ajuda +6" | Peças, XP, "% por conta própria" e "módulos estáveis" | Tudo, com o extrato |
| Celebração | Peça encaixando, faíscas e melodia | Só brilho e carimbo | — |

As colunas Ateliê e Laboratório descrevem o app, que tem a Oficina e a Loja. Na web, a área da criança mostra o robô e o contador de peças no Meu dia.

**Para todas as crianças**

- **Baixo estímulo:** nada se move e nenhum som toca. A celebração vira estática (["nenhum som com baixo estímulo, sons desligados ou volume zero"](../apps/mobile/test/regras-de-som.test.ts)).
- **Modo simples:** uma coisa por tela, com o robô e a próxima peça.
- **Leitor de tela:** o robô tem texto alternativo com o estágio e as peças, como "Faísca, estágio Funcionando. Hélice Turbo, Braços Funcionando, Antena Montado, Coração do peito Funcionando. 46 peças".
- **Nunca só cor:** nível em pontos e em texto, e conquista bloqueada com tracejado, cadeado e texto.
- As durações de movimento seguem a página "Movimento e som" do Figma.

## 16. Motivação e autonomia

O briefing pede que a gamificação se inspire em motivação interna, consequências lógicas e na filosofia Montessori (p. 3), e que pedir ajuda não penalize a criança (p. 9).

**Motivação interna.** A teoria da autodeterminação (Deci e Ryan) liga a motivação interna a três necessidades: autonomia, competência e vínculo. O TaskBot atende cada uma:

- **Autonomia:** a criança escolhe no "Eu escolho" e na ordem livre, e é ela quem pede a troca que quer.
- **Competência:** a peça do robô mostra o que ela já domina, e não uma nota. Por isso os pontos pesam a autonomia, e não a quantidade.
- **Vínculo:** as peças compram tempo em família, e o selo de família é da família inteira.

**Recompensa sem controle.** Recompensas esperadas e controladoras tendem a enfraquecer a motivação interna (meta-análise de Deci, Koestner e Ryan, 1999). Para reduzir esse efeito:

- as trocas são experiências juntos, e não objetos ("Prefira experiências juntos a objetos");
- o retorno é informativo (o que você já domina), e não comparativo;
- nada é retirado.

**Consequências lógicas** (Dreikurs). A consequência é ligada à ação e nunca é castigo. Se a criança não fez a tarefa, ela não foi feita: fica "não realizada" para os pais, sem perder peça nem nível. Se pediu ajuda, a peça cresce menos, mas cresce.

**Montessori.** A criança acompanha o próprio progresso, no próprio ritmo, sem comparação. O relógio é só um guia, e errar faz parte de aprender. "Revisar juntos" é convite, não reprovação.

**Pedir ajuda nunca custa:**

- as mesmas peças;
- pontos sempre positivos (+6);
- a primeira vez vale uma peça rara (Adesivo estrela);
- na fila, a marca "pediu ajuda" é informação, não falha.

**O que fica de fora de propósito:**

- ranking e comparação entre irmãos;
- sequência que se quebra;
- bônus por rapidez;
- perda de peças, de nível ou de conquista;
- contagem regressiva para a criança.

## 17. Cenários do briefing

### Cenário D · Pontos não são habilidades (p. 19)

| Pergunta do briefing | Resposta |
| --- | --- |
| O que diferencia quantidade de atividades de domínio de uma habilidade? | As peças contam a quantidade: são iguais em qualquer autonomia. Os pontos de evolução contam o domínio: valem 25, 12 ou 6 conforme a autonomia. O indicador "X de Y vezes por conta própria" mostra o domínio recente ([G2](#g2--cenário-d-quantidade-não-é-domínio)) |
| Como relacionar uma tarefa às habilidades que ela desenvolve? | Cada tarefa tem uma habilidade, que é a categoria do formulário. A ocorrência copia a habilidade, e o histórico não muda ([seção 3](#3-tarefas-habilidades-e-peças-do-robô)) |
| O que faz uma habilidade evoluir? Como mostrar essa evolução? | As tarefas feitas da habilidade, com pontos pela autonomia, a 100 pontos por nível. A evolução aparece na peça do robô (Ateliê), na árvore de habilidades (Laboratório) e no painel dos pais ([seções 6](#6-níveis-e-estágios) e [15](#15-representação-por-idade-e-por-necessidade)) |
| Como reconhecer conquistas sem criar uma dinâmica baseada apenas em cobrança? | Conquistas por marcos de nível e de autonomia, nunca por velocidade, sequência ou comparação. Elas nunca se perdem, a bloqueada é só tracejada, não há contagem regressiva, e pedir ajuda dá uma peça rara ([seção 9](#9-conquistas)) |

**Luísa e o irmão.** Luísa arruma a mochila por conta própria todo dia e, em 12 dias, leva a Hélice ao Turbo (12 × 25 = 300). O irmão faz 30 tarefas de Organização com ajuda: ganha mais peças, porque fez mais tarefas, mas a Hélice dele chega a Montado (30 × 6 = 180). O painel mostra "12 de 12" para ela e "0 de 30" para ele, sem pôr os dois lado a lado.

### Cenário E · Recompensas e resgates (p. 20)

| Pergunta do briefing | Resposta |
| --- | --- |
| Quando os pontos são creditados e quando podem ser utilizados? | As peças entram quando a ocorrência fica Feito (Terminei na automática ou aprovação do responsável) e podem ser usadas na hora. Os pontos de evolução entram no mesmo momento ([seções 4](#4-peças) e [5](#5-pontos-de-evolução)) |
| Uma troca precisa de aprovação? Quais são seus estados? | Sim, sempre de um responsável. Os estados são aguardando, combinada, realizada, recusada e cancelada ([seção 12](#12-trocas)) |
| Como tratar saldo insuficiente, repetição de uma solicitação e correções? | O pedido confere o saldo disponível, que já desconta as reservas: sem saldo, nada é criado ("Faltam 5 peças"). Pedir de novo devolve o mesmo pedido. A tarefa revisada usa Desfazer (até 10 minutos, se o saldo disponível cobre) ou Corrigir autonomia ([G8](#g8--cenário-e-duas-trocas-em-sequência)) |
| Como apresentar o histórico de ganhos, gastos e recompensas? | O extrato por criança mostra tarefa, bônus, reserva, troca e estorno, com quem fez e o saldo depois de cada linha. "Pedidos" mostra o estado de cada troca ([seção 13](#13-extrato-e-histórico)) |

**Pedro.** Pedro tem 55 peças e pede o filme (10): ficam 45 disponíveis. Ele pede o passeio (50), e o app responde "Faltam 5 peças", sem criar o pedido. Enquanto isso, um responsável percebe que uma tarefa aprovada há 5 minutos foi feita com ajuda. Ele desfaz e aprova de novo com "Com ajuda": as peças são as mesmas, e os pontos de evolução ficam no valor certo. Se já tivessem passado 10 minutos, ele usaria "Corrigir autonomia", e os pontos não desceriam.

## 18. Exemplos numéricos

Os exemplos usam a Família Souza das fixtures (`@taskbot/domain/testing`), com estes valores:

- **Lia:** 8 anos, Ateliê, 12 peças, 90 pontos em Organização e 0 nas outras habilidades.
- **Theo:** 13 anos, Laboratório, 30 peças, 40 pontos em Estudos e 0 nas outras.
- **Responsáveis:** Ana e Caio.

As tarefas são as das [regras de tarefas](./regras-de-tarefas.md#19-cenários-de-teste): "Arrumar a mochila" (3 peças, Organização, "Responsável confirma") e "Escovar os dentes" (1 peça, Autocuidado, "Automática"). As experiências são:

- "Escolher o filme da sexta", com 10 peças, como na fixture atual;
- "Cozinhar juntos", com 35 peças e "vira selo de família";
- "Passeio no parque", com 50 peças.

O relógio fica na quinta, 03/12/2026, às 18:00, e muda com `setNow` quando o exemplo pede.

### G1 · A aprovação credita peças e pontos

- **Dado:** a mochila de quinta está Aguardando confirmação. Lia tem 12 peças e 90 pontos em Organização (Nv 1, Rascunho, 90/100).
- **Quando:** às 18:00, Ana aprova com "Fez sozinho".
- **Então:**
  - +3 peças, saldo 15, com a linha "Arrumar a mochila · confirmada por Ana";
  - Organização vai a 115, e a Hélice passa a Montado (Nv 2), com a barra em 15/100;
  - Lia ganha a conquista `nivel:organizacao:2`, a Patente Nº 001, que celebra quando ela abrir o Meu dia;
  - o mascote fica com os níveis 2, 1, 1 e 1: média 1,25, estágio 1 · Rascunho.
- **Variação:** com "Com ajuda", as peças são as mesmas (saldo 15), Organização vai a 96, e não há patente.
- **Testes:** ["'Fez sozinho': +3 peças, Organização 115, Hélice no Nv 2 e a Patente Nº 001"](../packages/domain/test/aprovacao.test.ts) · ["jornada principal: a criança faz a tarefa, o responsável aprova e as peças e a evolução aparecem"](../apps/web/e2e/jornada.e2e.ts).

### G2 · Cenário D: quantidade não é domínio

- **Dado:** Lia e Theo com 0 ponto em Organização, e tarefas de Organização de 3 peças, todas nas últimas 4 semanas.
- **Quando:** Lia faz 12 tarefas, em 12 dias diferentes, aprovadas como "Fez sozinho". Theo faz 30, aprovadas como "Com ajuda".
- **Então:**
  - Lia ganha 36 peças e 300 pontos. A Hélice dela chega ao Nv 4 (Turbo), com o indicador "12 de 12 vezes por conta própria". Ela ganha 3 patentes, a Antena dourada (no 7º dia) e os Óculos aurora.
  - Theo ganha 90 peças e 180 pontos. A Hélice dele fica no Nv 2 (Beta, no Laboratório), com "0 de 30" e 1 página nova no manual.
  - Theo tem mais peças, porque fez mais tarefas. Lia tem mais domínio.
- **Testes:** ["Cenário D: autonomia evolui mais que quantidade"](../packages/domain/test/gamificacao.test.ts) · ["Lia ganha 3 patentes, a Antena dourada e os Óculos aurora; Theo, 1 página do manual"](../packages/domain/test/gamificacao.test.ts).

### G3 · Confirmação automática e pedido de ajuda

- **Dado:** "Escovar os dentes", com 0 ponto de Lia em Autocuidado e nenhuma peça rara.
- **Quando:** na quinta, Lia termina sem pedir ajuda. Na sexta, pede ajuda na etapa "Escovar", volta e termina.
- **Então:**
  - Na quinta: Feito na hora, com `sozinho`, +1 peça e Autocuidado 25. A linha do extrato diz "automática", sem responsável.
  - Na sexta: Feito, com `com_ajuda`, +1 peça e Autocuidado 31. Lia ganha o Adesivo estrela ("Pediu ajuda e terminou a tarefa").
  - Desfazer devolve `acao_nao_permitida` nas duas, porque a confirmação é automática.
- **Testes:** ["pedir ajuda vale as mesmas peças e dá o Adesivo estrela na primeira vez"](../packages/domain/test/aprovacao.test.ts).

### G4 · Desfazer em até 10 minutos

- **Dado:** o G1. Ana aprovou às 18:00, Lia tem 15 peças, Organização 115 e a Patente Nº 001.
- **Quando:** às 18:07, Ana desfaz. Às 18:30, Ana aprova de novo, com "Com lembrete". Às 18:41, ela tenta desfazer outra vez.
- **Então:**
  - Às 18:07, a mochila volta para Aguardando confirmação, e o estorno de 3 peças deixa o saldo em 12. Organização volta a 90, mas a Hélice continua Montado e a patente fica. A barra mostra 0/100.
  - Às 18:30, entram +3 peças (saldo 15), e Organização vai a 102. Não há patente nova nem outra celebração. A barra mostra 2/100.
  - Às 18:41, passaram 11 minutos da última aprovação, e o domínio devolve `acao_nao_permitida`. "Corrigir autonomia" continua disponível.
- **Testes:** ["desfazer em até 10 minutos devolve à fila e estorna; desfazer não tira conquista"](../packages/domain/test/aprovacao.test.ts) · ["depois de 10 minutos, desfazer devolve acao_nao_permitida, e corrigir autonomia continua disponível"](../packages/domain/test/aprovacao.test.ts).

### G5 · Desfazer com as peças reservadas

- **Dado:** Lia tem 7 peças. Às 18:00, Ana aprova a mochila (+3, saldo 10). Às 18:02, Lia pede "Escolher o filme da sexta" (10): o reservado fica em 10, e o disponível em 0.
- **Quando:** às 18:05, Ana tenta desfazer. Às 18:06, Ana recusa o pedido ("Agora não"). Às 18:08, tenta desfazer de novo.
- **Então:**
  - Às 18:05, o domínio devolve `acao_nao_permitida`, com a mensagem das peças reservadas, e nada muda.
  - Às 18:06, a reserva sai, e o disponível volta a 10.
  - Às 18:08, o Desfazer funciona, e o saldo fica em 7.
- **Testes:** ["desfazer não deixa o saldo disponível negativo"](../packages/domain/test/aprovacao.test.ts).

### G6 · Corrigir autonomia não diminui a evolução

- **Dado:** a mochila de quarta, 02/12, aprovada como "Com ajuda". Organização foi de 90 a 96, com +3 peças.
- **Quando:** na quinta, Caio corrige para "Fez sozinho". Depois, Ana corrige para "Com ajuda". Por fim, Ana corrige para "Fez sozinho" de novo.
- **Então:**
  - Na primeira correção, Organização vai a 115 (+19), e Lia ganha a Patente Nº 001.
  - Na segunda, Organização fica em 115, e a ocorrência passa a `com_ajuda`, que é o que o indicador conta.
  - Na terceira, nada muda nos pontos, porque 25 já foram creditados.
  - O saldo não muda em nenhuma correção. O histórico guarda as 3 correções, com o antes e o depois.
- **Testes:** ["corrigir autonomia não diminui a evolução, e corrigir de novo não soma duas vezes"](../packages/domain/test/aprovacao.test.ts).

### G7 · Bônus de constância

- **Dado:** a semana vai de segunda, 30/11, a domingo, 06/12. Lia tem tarefas feitas na segunda, na terça, na quarta e na quinta: 4 dias. Na sexta, 04/12, a escova ainda não foi feita.
- **Quando:** na sexta, às 20:00, Ana aprova a mochila de sexta. No sábado, Lia faz a escova.
- **Então:**
  - Às 20:00, a sexta é o 5º dia. Entram +3 da mochila e +5 do bônus, com a linha "Bônus de constância · 5 dias", do TaskBot.
  - O sábado não dá outro bônus.
- **Variação A:** às 20:05, Ana desfaz a mochila. A semana volta a ter 4 dias, e saem dois estornos, de 3 e de 5.
- **Variação B:** a escova de sexta foi feita às 07:10. O bônus chega nessa hora, com a escova. Se Ana desfaz a mochila às 20:05, só as 3 peças da mochila saem, porque a sexta continua com uma tarefa feita.
- **Variação C:** dias não seguidos também valem. Segunda, terça, quinta, sexta e domingo dão o bônus no domingo.
- **Variação D:** a mochila de sexta é aprovada só na segunda, 07/12. Ela conta para a semana de 30/11, e o bônus dessa semana chega na segunda.
- **Testes:** ["bônus com 5 dias na semana, seguidos ou não"](../packages/domain/test/gamificacao.test.ts) · ["a aprovação do 5º dia dá o bônus do TaskBot, e o sábado não dá outro (um bônus por semana)"](../packages/domain/test/aprovacao.test.ts) · ["desfazer recalcula o bônus: saem os estornos de 3 e de 5; aprovar de novo dá o bônus outra vez"](../packages/domain/test/aprovacao.test.ts) · ["a escova de sexta traz o bônus de manhã; desfazer a mochila tira só as 3 peças dela"](../packages/domain/test/aprovacao.test.ts) · ["vale a data da ocorrência, e não a da aprovação: a sexta aprovada na segunda dá o bônus da semana de 30/11"](../packages/domain/test/aprovacao.test.ts).

### G8 · Cenário E: duas trocas em sequência

- **Dado:** Theo tem 55 peças, já contando a "Lição de casa" (5 peças, Estudos), que Caio aprovou às 17:58 como "Fez sozinho". Com ela, Estudos foi de 40 a 65.
- **Quando e então:**
  - Às 18:00, Theo pede "Escolher o filme da sexta" (10). O pedido fica aguardando. O saldo continua 55, o reservado vai a 10 e o disponível a 45, e os responsáveis recebem o aviso.
  - Às 18:00, Theo toca de novo e recebe o mesmo pedido.
  - Às 18:01, Theo pede "Passeio no parque" (50). O domínio devolve `saldo_insuficiente`, e a loja mostra "Faltam 5 peças". Nenhum pedido é criado.
  - Às 18:03, Ana percebe que a lição foi feita com ajuda e desfaz a aprovação. O estorno de 5 deixa o saldo em 50 e o disponível em 40, e Estudos volta a 40.
  - Às 18:04, Ana aprova a lição de novo, com "Com ajuda". O saldo volta a 55 (disponível 45), e Estudos vai a 46.
  - Às 18:05, Caio combina sexta, 04/12, e aprova o filme. O pedido fica combinado, e a linha de troca de 10 deixa o saldo em 45, o reservado em 0 e o disponível em 45.
  - Na sexta, às 21:00, Caio marca a troca como realizada. O filme não vira selo.
- **Testes:** ["Cenário E: a segunda troca sem saldo recebe saldo_insuficiente, sem débito"](../packages/domain/test/gamificacao.test.ts) · ["pedir de novo devolve o mesmo pedido"](../packages/domain/test/gamificacao.test.ts).

### G9 · Dois responsáveis decidem a mesma troca

- **Dado:** Lia tem 40 peças e pediu "Cozinhar juntos" (35), que está aguardando.
- **Quando:** Ana e Caio tocam em "Combinar data e aprovar" ao mesmo tempo, às 18:02. Logo depois, Caio toca em "Agora não". No sábado, Ana marca a troca como realizada e, sem querer, toca duas vezes.
- **Então:**
  - Há um débito só, de 35, e o saldo fica em 5.
  - Caio recebe `status_invalido` nas duas ações e vê "já aprovada por Ana às 18h02".
  - No sábado, Lia e Theo ganham o selo de família "Cozinhar juntos", e cada um celebra uma vez. O segundo toque não muda nada.
- **Testes:** ["aprovar a mesma troca duas vezes debita uma vez"](../packages/domain/test/gamificacao.test.ts) · ["realizar dá o selo para as crianças da família"](../packages/domain/test/gamificacao.test.ts).

### G10 · A conquista celebra uma vez e sobrevive à troca de interface

- **Dado:** o G1. Lia tem a Patente Nº 001 da Hélice, ainda não vista.
- **Quando:** Lia abre o Meu dia. Depois, abre de novo. Em 12/04/2029, ela faz 11 anos e passa ao Laboratório.
- **Então:**
  - Na primeira vez, ela vê a celebração (peça encaixando, faíscas e melodia; estática e sem som no baixo estímulo), e `markAchievementSeen` grava a hora. Na segunda vez, não há celebração.
  - No Laboratório, os mesmos dados aparecem como "Organização · Nv 2 · Beta" e "5 de 16 páginas": as 4 páginas que vêm abertas mais a de Organização Nv 2. Nada se perde.
- **Testes:** ["a conquista celebra uma vez"](../packages/domain/test/gamificacao.test.ts) · ["trocar de interface mantém as conquistas"](../packages/domain/test/gamificacao.test.ts) · ["a aprovação dá a Patente Nº 001, que celebra uma vez e fica depois do Desfazer (G1, G4, G10)"](../packages/domain/test/oficina.test.ts).

## 19. Limitações conhecidas

| Limitação | Efeito hoje |
| --- | --- |
| "Corrigir autonomia" não tem tela | A regra (`correctAutonomy` e `correct_autonomy`) está pronta e testada, mas nem a web nem o app têm o botão. Passados os 10 minutos do Desfazer, o responsável não tem como corrigir a autonomia |
| Desmarcar uma troca combinada | Não existe. Depois de combinar, o responsável pode mudar o dia ou marcar como realizada, e as peças não voltam |
| Selo "Família em equipe" | O selo tem desenho, mas nenhuma regra o concede. Os selos que existem são os das experiências |
| Oficina, Loja e celebração na web | Ficam só no app. Na web, a criança vê o robô e as peças no Meu dia |
| Ajuste manual de peças | Não existe, de propósito ([seção 4](#4-peças)) |
