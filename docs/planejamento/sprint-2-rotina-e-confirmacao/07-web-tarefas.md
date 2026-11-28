# S2-07 — Web: Tarefas (rotina combinada)

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/tarefas` |
| **Depende de** | S1-04, S1-08 |
| **Desbloqueia** | S2-10, S4-01 |

## Contexto

O briefing pede o CRUD com título, ícone, categoria, etapas opcionais, recorrência, horário, nível de confirmação, pontuação e atribuição à criança (p. 10). A visão geral inclui "Eu escolho" e ordem livre. Não há tela no Figma: montar com os componentes.

## Implementação

1. Lista por criança e período, com filtros e "arquivar" (nunca excluir, para preservar o histórico).
2. Formulário:
   - **Básico:** título, ícone (seletor dos ícones Duotone), habilidade e categoria;
   - **Etapas:** adicionar, ordenar e apagar etapas, cada uma com duração opcional;
   - **Recorrência:** uma vez, diária ou dias da semana; período e horário;
   - **Confirmação:** automática ou pelo responsável; peças;
   - **Escolhas:** grupo "Eu escolho" e "ordem livre".
3. Validação com mensagens perto do campo, ligadas por `aria-describedby`; erro identificado por texto e ícone, não só por cor.
4. Edição com versão: em conflito, "Esta tarefa foi alterada por Caio às 18h05. Recarregar e aplicar de novo?".
5. Aviso de que a mudança vale de hoje em diante.

## Validação

- [ ] Tarefa criada aparece no Meu dia do app (mesmo banco)
- [ ] Editar o horário na quinta não altera as ocorrências de segunda a quarta
- [ ] Formulário completo só com teclado e com leitor de tela (NVDA)
