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

Os campos e as regras de edição estão no [ADR-001](../../adr/0001-regras-de-tarefas.md) e nas seções [7](../../regras-de-tarefas.md#7-tarefa-campos-e-atribuição) e [10](../../regras-de-tarefas.md#10-edição-e-histórico) das regras de tarefas.

## Implementação

1. Lista por criança e período, só com as versões vigentes, com filtros e "arquivar" (nunca excluir). Arquivar tira a tarefa da rotina a partir do corte, e o histórico continua. A tarefa "Eu escolho" aparece como uma linha só ("Atividade da noite · escolha 1 de 3").
2. Formulário, com os campos do Figma:
   - **Básico:** título, ícone (seletor dos ícones Duotone), criança e categoria. A categoria é a habilidade; não há outro campo;
   - **Quando:** período, horário (dentro do período), minutos (de 1 a 120: o tempo da tarefa inteira, que alimenta o relógio) e recorrência (uma vez ou dias da semana);
   - **Confirmação e peças:** "Automática" ou "Responsável confirma". "Enviar foto" fica escondido enquanto for P2;
   - **Etapas:** uma por linha, numa área de texto, até 10;
   - **Escolhas:** "A criança escolhe a ordem" e "Eu escolho", com 3 opções (título, ícone e uma dica curta, como "15 min · na mesa da sala"). As opções usam o horário, as peças e a habilidade da tarefa, e uma tarefa com opções não tem etapas.
3. Validação com mensagens perto do campo, ligadas por `aria-describedby`, a partir do erro `dados_invalidos` do domínio; erro identificado por texto e ícone, não só por cor.
4. Edição com versão: em conflito, "Esta tarefa foi alterada por Caio às 18h05. Recarregar e aplicar de novo?".
5. Tarefa recorrente: "Aplicar a mudança em: Só hoje / Daqui para frente", com o aviso "Os dias anteriores ficam como estão".
   - "Daqui para frente" é o padrão (P0). Quando a criança já mexeu na de hoje, o corte é amanhã, e o formulário avisa: "Lia já começou a de hoje, então a mudança vale a partir de amanhã."
   - "Só hoje" é P1: grava uma exceção `alterada` na ocorrência (caso de uso no domínio + teste). Só vale antes de a criança mexer na de hoje e só para título, ícone, período, horário, minutos, etapas ou peças. Se a mudança envolve criança, recorrência ou confirmação, a opção fica desabilitada.

## Validação

- [ ] Tarefa criada aparece no Meu dia do app (mesmo banco)
- [ ] Editar o horário na quinta não altera as ocorrências de segunda a quarta
- [ ] Editar depois que a criança começou a de hoje: a de hoje continua como estava, e o aviso explica que a mudança vale a partir de amanhã
- [ ] Tarefa "Eu escolho" salva com 3 opções e aparece como um cartão só no Meu dia
- [ ] (P1) "Só hoje" muda só a ocorrência do dia; a de amanhã segue a tarefa
- [ ] Formulário completo só com teclado e com leitor de tela (NVDA)
