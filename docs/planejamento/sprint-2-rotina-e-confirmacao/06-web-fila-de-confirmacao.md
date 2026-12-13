# S2-06 — Web: Fila de confirmação

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/fila-web` |
| **Depende de** | S1-03, S2-09 |
| **Desbloqueia** | S4-01 |

## Contexto

`(pais)/fila/page.tsx` só mostra a contagem, com um TODO para as Server Actions. O briefing pede aprovação individual e em lote, preservando quem confirmou (p. 10).

## Implementação

1. Lista com a Linha de aprovação do Figma: tarefa, criança, horário de envio, peças, habilidade e a marca "pediu ajuda".
2. Autonomia por item (Fez sozinho, Com lembrete, Com ajuda), que já vem marcada: "Com ajuda" quando a criança pediu ajuda e "Fez sozinho" nos outros casos. Assim, "Aprovar" confirma com 1 toque (briefing original, p. 4). Server Actions `approveCompletion`, `approveInBatch` e `reviewTogether`; o lote mantém "com ajuda" quando a criança pediu.
3. "Revisar juntos" só aparece nas ocorrências de hoje. Nas de dias passados, a linha mostra só "Aprovar": a criança fez a parte dela e não tem mais como refazer ([ADR-001](../../adr/0001-regras-de-tarefas.md)).
4. Texto do Figma: "Diga como foi: isso faz a peça do robô evoluir. As peças da loja são as mesmas em qualquer caso. 'Revisar juntos' devolve a tarefa sem tirar nada."
5. "Aprovadas hoje" com quem aprovou e quando; "Desfazer" por 10 min, só nas aprovações feitas por um responsável.
6. Conflito: se outro responsável agiu antes, a fila tira o item e mostra quem fez e quando: "Já aprovada por Ana às 18h02" ou "Ana pediu para revisar juntos às 19h40".

## Validação

- [x] Clique duplo em "Aprovar" gera um crédito só
- [x] "Aprovar" e "Revisar juntos" ao mesmo tempo: vale o primeiro, e o outro responsável vê quem fez e quando (cenário E4 das [regras de tarefas](../../regras-de-tarefas.md#19-cenários-de-teste))
- [x] "Revisar juntos" não aparece nas ocorrências de dias passados
- [x] Toda a fila operável por teclado; resultado anunciado por `aria-live`

## Cuidados

- **Domínio:** a tela usa `getConfirmationQueue` e `approveEach`, criados no S2-04 para a fila do app. No lote, cada tarefa vai com a autonomia marcada na linha dela.
- **Tempo real:** a web assinava o canal antes de ler a sessão dos cookies, entrava como anônima e o banco recusava. `subscribeToFamilyChanges` agora espera `realtime.setAuth()`. A correção vale também para o Painel (S2-05) e para o app.
- **Clique duplo:** a linha aprovada sai e a de baixo sobe para o lugar dela. A linha ignora o segundo clique, para ele não aprovar a tarefa seguinte.
- **Foco:** quando a linha com foco sai da fila, o foco vai para a linha vizinha ou para o título. Ele não vai para o "Aprovar" da vizinha, pelo mesmo motivo.
- **No celular, diferente do Figma:** a caixa de seleção e "Selecionar todas" continuam aparecendo, porque sem elas não dá para aprovar em lote pelo celular. Falta confirmar com o design.
- **Modo demonstração:** a fila da web abre vazia, porque os dados de exemplo não têm tarefa enviada e a criança só entra na web no S3-08.
- **Falta testar** com leitor de tela (NVDA). O `aria-live` foi conferido no DOM e com o axe.
