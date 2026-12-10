# S2-05 — Web: Painel da semana

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/painel` |
| **Depende de** | S1-09, S2-09 |
| **Desbloqueia** | S4-01 |

## Contexto

O painel atual é uma tabela de contagens. O Figma ("Pais · Painel da semana") traz seletor de filho, 4 cartões de resumo, barras por dia com a agenda da escola, "Hoje, Lia" com ações e o robô com as peças por autonomia.

As contagens e as regras de "Adiar" e "Hoje não" estão no [ADR-001](../../adr/0001-regras-de-tarefas.md) e na [seção 12 das regras de tarefas](../../regras-de-tarefas.md#12-adiar-hoje-não-e-não-realizada).

## Implementação

1. Server Component com `getWeekBoard` v2 e seletor de filho na URL (`?crianca=`). Por dia: feito, aguardando, pendente (abertas de hoje e dos próximos dias) e não realizado (abertas dos dias que passaram). A adiada conta na nova data, e a cancelada fica fora da conta.
2. Barras do dia com estados por cor, símbolo e texto ("7/8"), legenda e alternativa em tabela para leitor de tela. Não realizada, Adiada ("Adiada para sex") e Cancelada usam os selos neutros do Figma, nunca vermelho.
3. "Hoje, …" com a Linha de tarefa (pais), com Server Actions e revalidação:
   - Confirmar (Aguardando confirmação) e Feito;
   - Adiar e "Hoje não" (`postponeOccurrence` e `cancelOccurrence`), só enquanto a criança não enviou;
   - o seletor de data do Adiar só oferece dias depois da data prevista em que a tarefa não acontece. Se não houver nenhum (tarefa de todo dia), a tela sugere "Hoje não";
   - "Desfazer" o adiamento ou o "Hoje não" (P1), enquanto a data prevista não passou;
   - se a criança enviou enquanto isso (`status_invalido`), a linha mostra o estado atual.
4. Nas linhas, a opção escolhida no "Eu escolho" e o selo "Pausada · pediu ajuda" quando a criança pediu ajuda.
5. Cartão do robô: interface atual (por idade ou fixa) e "X de Y vezes por conta própria" por habilidade.
6. Atualização em tempo real pelos alertas (`router.refresh()`).

## Validação

- [x] Números do painel batem com o caso de uso (teste do domínio com a Família Souza)
- [x] A ocorrência cancelada não entra na conta, e a adiada conta na nova data
- [x] Adiar e "Hoje não" somem depois que a criança envia
- [x] Gráfico de barras compreensível só pelo texto (sem depender de cor)
- [x] Desktop, tablet e mobile conforme o Figma, com a diferença no celular descrita em Cuidados

## Cuidados

- **Domínio:**
  - `getTodayBoard` monta o "Hoje, …": as tarefas de hoje e também as que saíram do dia (adiadas e "Hoje não"), para o Desfazer;
  - `getRobotPanel` monta o cartão do robô;
  - `postponeTargets` repete as regras do `postponeOccurrence`, para o Adiar só oferecer datas aceitas (até 7 dias depois da prevista);
  - `ChildWeek` ganhou `today`.
- **Sem as portas v2 no adaptador Supabase** (até o S1-03), o painel mostra o resumo e as barras, e no lugar do "Hoje" e do robô aparece "Hoje e robô indisponíveis". As ações respondem com o mesmo aviso.
- **Confirmar no painel** aprova com 1 toque: "Com ajuda" se a criança pediu ajuda, "Fez sozinho" nos outros casos. Escolher a autonomia fica na Fila (S2-06), e dá para corrigir depois.
- **Tempo real:** `src/infra/tempo-real.tsx` assina os alertas da família (`subscribeToFamilyAlerts`) e chama `router.refresh()`. Ainda não foi testado contra o Supabase local.
- **Nome do robô:** "Faísca" para todos, até o S2-08 trazer o `robot_name` para a entidade `Child`.
- **No celular, diferente do Figma:** as barras da semana e as ações das linhas continuam aparecendo, porque sem elas o responsável não consegue agir pelo celular. A agenda vira uma lista embaixo das barras. Falta confirmar com o design.
- `LinhaDeTarefa` (web e nativo) ganhou `textoDoStatus`, para "Adiada para sex".
