# S2-07 — Web: Tarefas (rotina combinada)

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 2.5 dias (0.5 de P1: "Só hoje") |
| **Prioridade** | P0 (item 5 é P1) |
| **Branch** | `dev2-web/tarefas` |
| **Depende de** | S1-04, S1-08 |
| **Desbloqueia** | S2-10, S4-01 |

## Contexto

O briefing pede o CRUD com título, ícone, categoria, etapas opcionais, recorrência, horário, nível de confirmação, pontuação e atribuição à criança (p. 10). A visão geral inclui "Eu escolho" e ordem livre. O Figma tem a tela "Pais · Tarefas" nos 4 formatos, com a lista "Rotina combinada" e o painel "Editar tarefa".

## Implementação

1. Lista por criança e período, com filtros e "arquivar" (nunca excluir, para preservar o histórico).
2. Formulário, com os campos do Figma:
   - **Básico:** título, ícone (seletor dos ícones Duotone), criança e categoria (habilidade);
   - **Quando:** período, horário, minutos e recorrência (uma vez ou dias da semana);
   - **Confirmação e peças:** "Automática" ou "Responsável confirma". "Enviar foto" fica escondido enquanto for P2;
   - **Etapas:** uma por linha, numa área de texto;
   - **Escolhas:** "A criança escolhe a ordem" e o grupo "Eu escolho".
3. Validação com mensagens perto do campo, ligadas por `aria-describedby`; erro identificado por texto e ícone, não só por cor.
4. Edição com versão: em conflito, "Esta tarefa foi alterada por Caio às 18h05. Recarregar e aplicar de novo?".
5. Tarefa recorrente: "Aplicar a mudança em: Só hoje / Daqui para frente", com o aviso "Os dias anteriores ficam como estão". "Daqui para frente" é o padrão (P0). "Só hoje" é P1: grava uma exceção `alterada` na ocorrência (caso de uso no domínio + teste).

## Validação

- [ ] Tarefa criada aparece no Meu dia do app (mesmo banco)
- [ ] Editar o horário na quinta não altera as ocorrências de segunda a quarta
- [ ] (P1) "Só hoje" muda só a ocorrência do dia; a de amanhã segue a tarefa
- [ ] Formulário completo só com teclado e com leitor de tela (NVDA)
