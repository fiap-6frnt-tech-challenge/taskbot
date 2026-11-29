# S1-04 — Domínio: tarefas, recorrência e ocorrências

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/dominio-tarefas` |
| **Depende de** | S0-05 |
| **Desbloqueia** | S1-03, S1-05, S2-05, S2-07 |

## Contexto

Não há casos de uso de CRUD de tarefas, e o "hoje" vem do fuso do servidor (`toIsoDate(new Date())` em `my-day.ts` e `week-board.ts`). O painel conta dias passados sem conclusão como "pendente".

## Implementação

1. **Primeiro PR (D6): só tipos e portas** (`TaskRepository` v2, `OccurrenceExceptionRepository`, novos status, erros) para o Dev 1 começar o adaptador.
2. **Fuso da família:** `Clock.today(timezone)` e `toIsoDate` no fuso da família, com testes nas viradas (23h59 e 00h00).
3. **CRUD:** `createTask`, `updateTask` (versão e `conflito_de_versao`; vale daqui para frente, e o "Só hoje" (P1) fica no S2-07), `archiveTask`, `listTasks` com validação (título, ícone, categoria, etapas, recorrência, horário, confirmação, peças, criança).
4. **Ocorrências:** gerar as do dia a partir da recorrência e das exceções; `postponeOccurrence`, `cancelOccurrence`; status derivado `nao_realizada` para dias passados.
5. **Meu dia e painel v2:** usar ocorrências (adiadas aparecem na nova data), contar `nao_realizada` no painel e manter a agenda escolar.
6. Erros novos no `DomainError`: `conflito_de_versao`, `acao_nao_permitida`.

## Validação

- [ ] Cenário A do briefing em teste: mochila de segunda a sexta, quarta não feita, horário alterado na quinta, histórico intacto
- [ ] Edição simultânea: a segunda gravação recebe `conflito_de_versao`
- [ ] Nenhum `new Date()` nos casos de uso (checar com `git grep`)
