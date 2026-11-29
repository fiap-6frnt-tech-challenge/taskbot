# S0-01 — Board, fluxo de Git e templates

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 0.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/fluxo-de-git` |
| **Depende de** | — |
| **Desbloqueia** | todas as tasks (base dos PRs) |

## Contexto

O repositório tem só a `main`, sem proteção nem templates. Com 3 devs em paralelo, a `main` precisa exigir PR, revisão e CI verde.

## Implementação

1. **Proteção da `main`** (Settings → Branches): exigir PR, 1 aprovação e os checks da CI (`Lint, typecheck e testes`, `Build web`, `Build mobile`, `Build storybook`); bloquear force-push.
2. **Template de PR** em `.github/pull_request_template.md`:

   ```markdown
   ## O que muda

   ## Task
   docs/planejamento/sprint-X-.../NN-....md

   ## Checklist
   - [ ] Domínio sem framework; porta nova atualizada nos 3 arquivos (ports, in-memory, supabase-adapter)
   - [ ] Tabela ou RPC nova com RLS e teste de isolamento
   - [ ] Testes acompanham a mudança
   - [ ] Componente novo no Storybook, com estados e modos
   - [ ] Acessibilidade: teclado, rótulos, contraste, 48 px, nunca só cor
   - [ ] Nenhum segredo no código; variável nova no `.env.example`
   ```

3. **Board** no GitHub Projects com as tasks deste plano: colunas Backlog, Em andamento, Em revisão e Feito; labels `P0`, `P1`, `P2`, `sprint-0` a `sprint-4`, `track:dados`, `track:web`, `track:app`.
4. **Conventional Commits** registrados no README (seção "Como contribuir").

## Validação

- [ ] Um PR de teste mostra o template e os checks obrigatórios
- [ ] Board com todas as tasks e responsáveis
- [ ] Push direto na `main` é recusado

## Cuidados

- O GitHub só mostra o template de PR depois que ele chega à branch padrão: faça este PR primeiro.
- Mantenha o administrador fora da regra (`enforce_admins` desligado) só se for preciso para um hotfix de entrega.
