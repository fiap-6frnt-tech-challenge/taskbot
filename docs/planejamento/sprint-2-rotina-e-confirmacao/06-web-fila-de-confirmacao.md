# S2-06 — Web: Fila de confirmação

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/fila` |
| **Depende de** | S1-03, S2-09 |
| **Desbloqueia** | S4-01 |

## Contexto

`(pais)/fila/page.tsx` só mostra a contagem, com um TODO para as Server Actions. O briefing pede aprovação individual e em lote, preservando quem confirmou (p. 10).

## Implementação

1. Lista com a Linha de aprovação do Figma: tarefa, criança, horário de envio, peças, habilidade e a marca "pediu ajuda".
2. Autonomia por item (Fez sozinho, Com lembrete, Com ajuda) e Server Actions `approveCompletion`, `approveInBatch` e `reviewTogether`; o lote mantém "com ajuda" quando a criança pediu.
3. Texto do Figma: "Diga como foi: isso faz a peça do robô evoluir. As peças da loja são as mesmas em qualquer caso. 'Revisar juntos' devolve a tarefa sem tirar nada."
4. "Aprovadas hoje" com quem aprovou e quando; "Desfazer" por 10 min.
5. Conflito: se outro responsável aprovou antes, mostrar "Já aprovada por Ana às 18h02" e tirar o item da fila.

## Validação

- [ ] Clique duplo em "Aprovar" gera um crédito só
- [ ] Toda a fila operável por teclado; resultado anunciado por `aria-live`
