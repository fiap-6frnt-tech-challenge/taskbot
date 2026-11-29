# S0-07 — Módulos por funcionalidade e regra de dependência

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 0.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/modulos` |
| **Depende de** | — |
| **Desbloqueia** | S1-09, S2-03 e as telas dos sprints seguintes |

## Contexto

O briefing original pede "separação clara entre módulos (painel, tarefas, perfil, configurações)" (p. 5), e a avaliação dá 6 pontos para Clean Architecture e modularização. Hoje os apps separam as telas só por área (`src/modules/crianca` e `src/modules/pais`), e a regra de dependência existe apenas como convenção.

## Implementação

1. **Módulos por funcionalidade** em `src/modules/` dos dois apps, com nomes em português:
   - web: `acesso`, `painel`, `fila`, `tarefas`, `familia`, `agenda`, `recompensas`, `trocas`, `alertas`, `historico` e `preferencias`; na área da criança, `meu-dia` e `tarefa`;
   - app: `acesso`, `meu-dia`, `tarefa` (guiada e foco), `escolhas`, `oficina`, `loja`, `painel`, `fila` e `alertas`.
2. Cada módulo expõe só o próprio `index.ts`. O que é comum fica em `src/shared`, e a composição continua em `src/infra`.
3. As telas atuais saem de `crianca/` e `pais/` e vão para os módulos novos.
4. **Regra de dependência na CI** com o dependency-cruiser (open source), no job de qualidade:
   - `@taskbot/domain` não importa apps, adaptadores, React, Next, Expo nem Supabase;
   - os apps só usam `@taskbot/supabase-adapter` dentro de `src/infra`;
   - um módulo não importa o interior de outro, só o `index.ts`;
   - `@taskbot/ui` e `@taskbot/ui-native` não importam apps nem adaptadores.
5. Script `pnpm deps:grafo`, que gera em Mermaid o diagrama de dependências usado no `docs/arquitetura.md` (S4-04).

## Validação

- [ ] Um import proibido de propósito (o domínio importando `@supabase/supabase-js`) deixa a CI vermelha
- [ ] As telas do Sprint 1 em diante nascem no módulo da sua funcionalidade
- [ ] `pnpm test`, `pnpm typecheck` e os builds continuam verdes depois da mudança
