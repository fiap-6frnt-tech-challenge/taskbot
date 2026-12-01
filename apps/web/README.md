# @taskbot/web

Versão web do TaskBot em Next.js (App Router).

```bash
pnpm --filter @taskbot/web dev   # http://localhost:3000
```

- `src/app/(crianca)` e `src/app/(pais)`: rotas de cada área.
- `src/modules`: uma pasta por funcionalidade (pais: `painel`, `fila`, `tarefas`, `familia`, `agenda`...; criança: `meu-dia` e `tarefa`). Rotas e outros módulos importam só o `index.ts` de cada uma, e o que for comum a mais de um módulo vai para `src/shared`.
- `src/infra/container.ts`: escolhe o adaptador (Supabase ou demonstração em memória).

Sem `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` em `.env.local`, roda em modo demonstração.
