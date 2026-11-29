# S0-03 — ADR-001 · Regras de tarefas

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/adr-regras-de-tarefas` |
| **Depende de** | — |
| **Desbloqueia** | S0-04, S1-01, S1-04, S1-05 |

## Contexto

O briefing exige uma seção de regras de negócio de tarefas (p. 18) e avalia a coerência entre o documentado e o implementado. Hoje o domínio só conhece `aguardando` e `aprovada`, e não há regra para adiar, cancelar, não realizar, revisar, interromper ou escolher. Os cenários A e B (p. 15 e 16) são o roteiro.

## Implementação

1. `docs/adr/0001-regras-de-tarefas.md` com a decisão e as alternativas.
2. Rascunho de `docs/regras-de-tarefas.md`, partindo de [Regras propostas](../PLANO.md#regras-propostas-a-confirmar-nos-adrs-do-sprint-0):
   - diagrama de estados (Mermaid) com transições e ator autorizado em cada uma;
   - atribuição, recorrência (uma vez, diária, semanal), horários e fuso da família;
   - edição "Daqui para frente" (padrão) ou "Só hoje" (exceção da ocorrência, P1), cópia na ocorrência e arquivamento em vez de exclusão;
   - níveis de confirmação: "Automática" e "Responsável confirma"; "Enviar foto" (P2) entra só como nível futuro, com as regras de privacidade do [PLANO](../PLANO.md#o-que-o-figma-completo-acrescenta);
   - critérios de conclusão, "Revisar juntos" e não realizada, tratados como consequências lógicas e nunca como punição (briefing p. 3);
   - "Eu escolho": 1 de 3 (grupo por dia) e ordem livre (ordem do dia por período);
   - temporizador (fim não encerra), interrupção (pausada) e pedido de ajuda (marca, não estado);
   - ações repetidas e simultâneas (referência ao ADR-004);
   - 1 cenário feliz e pelo menos 2 de exceção, com resultado esperado.
3. Revisão com o Dev 1 (impacto no schema) e com o Dev 3 (telas e textos para a criança).

## Validação

- [ ] Cada transição tem ator e teste previsto (vira caso de teste no S1-04 e S1-05)
- [ ] Os cenários A e B do briefing estão respondidos ponto a ponto
- [ ] Nenhuma regra pune a criança (texto, cor ou perda de peças)

## Cuidados

- O Figma já usa os selos A fazer, Em andamento, Pausada, Aguardando, Em revisão e Feito: use os mesmos nomes.
- A tela "Pais · Tarefas" do Figma tem os textos da edição de tarefa recorrente: "Aplicar a mudança em: Só hoje / Daqui para frente" e "Os dias anteriores ficam como estão". Use os mesmos.
- Mantenha os valores de enum em português (convenção do repositório).
