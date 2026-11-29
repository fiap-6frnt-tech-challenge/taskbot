# S0-04 — ADR-002 · Gamificação

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/adr-gamificacao` |
| **Depende de** | S0-03 (rascunho) |
| **Desbloqueia** | S1-01, S1-06, S3-04, S3-05, S3-09 |

## Contexto

O briefing pede a estratégia de gamificação documentada e testada (p. 21) e separa pontos de habilidades (Cenário D, p. 19). O domínio atual soma XP total em 3 estágios; o Figma tem uma peça do robô por habilidade (Hélice, Braços, Antena, Coração do peito), 4 estágios e conquistas que nunca se perdem.

## Decisões já aceitas (28/11)

- O robô tem uma peça por habilidade (Organização → Hélice, Autocuidado → Braços, Estudos → Antena, Ajudar em casa → Coração do peito), cada uma com 4 estágios: Rascunho → Montado → Funcionando → Turbo.
- O responsável pode desfazer uma aprovação por até 10 minutos; depois, só corrige a autonomia, e a evolução nunca diminui.

**Falta decidir neste ADR:**

- os pontos por autonomia e os de cada estágio. O Figma usa +25 (sozinho), +12 (com lembrete) e +6 (com ajuda) por tarefa, e 100 pontos por nível. A recomendação é adotar esses números no lugar de 3, 2 e 1, porque as telas já os mostram;
- como o estágio geral do mascote (5 variantes no Figma, incluindo "Turbo com peças raras") deriva das 4 peças;
- os critérios de cada conquista. O Figma tem 12 patentes no Ateliê e 16 páginas de manual no Laboratório;
- o "Bônus de constância · 5 dias" que aparece no extrato do Figma. Ele não pode virar sequência que se perde: a sugestão é contar 5 dias com tarefa feita na semana, sem exigir dias seguidos;
- quais experiências viram selo de família quando a troca é realizada (no Figma, "Cozinhar juntos");
- os nomes e critérios dos 4 níveis de cada habilidade. O Figma já sugere alguns, como "Lembra sozinho da higiene".

Sugestão para o estágio geral: média dos estágios das peças, arredondada para baixo. Assim, uma habilidade pouco praticada não trava o robô inteiro.

## Implementação

1. `docs/adr/0002-gamificacao.md` (status **aceito**) e rascunho de `docs/gamificacao.md` com:
   - **Peças:** crédito na aprovação, valor da tarefa, igual para qualquer autonomia; extrato com ganhos, gastos e estornos.
   - **Evolução:** pontos por autonomia; pontos de cada estágio da peça; estágio geral do mascote; "X de Y vezes por conta própria" (indicador de domínio do painel).
   - **Conquistas:** patentes (Ateliê), manuais técnicos (Laboratório), peças raras e selo da família, com critérios de autonomia e domínio, sem velocidade nem sequências que se perdem.
   - **Trocas:** estados com os nomes do Figma: aguardando, combinada (aprovada, com o dia a combinar), realizada, recusada e cancelada (pela criança). Também saldo disponível com reserva, pedido repetido e saldo insuficiente.
   - **Correções:** "Desfazer" por 10 min (bloqueado se as peças já estiverem reservadas numa troca) e correção de autonomia (evolução nunca diminui).
   - **Representação por idade:** Ateliê (robô, patentes, celebração) e Laboratório (árvore de habilidades, manual técnico, só brilho e carimbo).
   - **Justificativa:** motivação interna, consequências lógicas e Montessori (briefing p. 3), pedir ajuda sem penalidade, sem ranking nem comparação entre irmãos.
2. Exemplos numéricos (Lia e Theo, Família Souza) para virar testes no S1-06.

## Validação

- [ ] O Cenário D e o Cenário E do briefing estão respondidos ponto a ponto
- [ ] Cada regra tem um exemplo numérico testável
- [ ] Termos iguais aos do Figma (peças, patentes, manuais técnicos, vitrine, selos de família)
