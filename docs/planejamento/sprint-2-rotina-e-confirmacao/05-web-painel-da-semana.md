# S2-05 — Web: Painel da semana

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/painel` |
| **Depende de** | S1-09, S2-09 (parcial) |
| **Desbloqueia** | S4-01 |

## Contexto

O painel atual é uma tabela de contagens. O Figma ("Pais · Painel da semana") traz seletor de filho, 4 cartões de resumo, barras por dia com a agenda da escola, "Hoje, Lia" com ações e o robô com as peças por autonomia.

## Implementação

1. Server Component com `getWeekBoard` v2 (feito, aguardando, pendente e não realizado por dia) e seletor de filho na URL (`?crianca=`).
2. Barras do dia com estados por cor, símbolo e texto ("7/8"), legenda e alternativa em tabela para leitor de tela.
3. "Hoje, …" com a Linha de tarefa (pais): Confirmar, Adiar (para outra data) e Feito; Server Actions com revalidação.
4. Cartão do robô: interface atual (por idade ou fixa) e "X de Y vezes por conta própria" por habilidade.
5. Atualização em tempo real pelos alertas (`router.refresh()`).

## Validação

- [ ] Números do painel batem com o caso de uso (teste do domínio com a Família Souza)
- [ ] Gráfico de barras compreensível só pelo texto (sem depender de cor)
- [ ] Desktop, tablet e mobile conforme o Figma
