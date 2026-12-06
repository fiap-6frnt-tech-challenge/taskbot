# @taskbot/web

Versão web do TaskBot em Next.js (App Router).

```bash
pnpm --filter @taskbot/web dev   # http://localhost:3000
```

- `src/app/(acesso)`, `src/app/(crianca)` e `src/app/(pais)`: rotas de cada área.
- `src/modules`: uma pasta por funcionalidade (acesso: `acesso`; pais: `painel`, `fila`, `tarefas`, `familia`, `agenda`...; criança: `meu-dia` e `tarefa`). Rotas e outros módulos importam só o `index.ts` de cada uma, e o que for comum a mais de um módulo vai para `src/shared`.
- `src/infra`: a composição e o Supabase.
  - `container.ts`: `getDeps()` e `getSessao()` montam as dependências e dizem quem está usando; `exigirResponsavel()` protege as páginas dos pais.
  - `supabase.ts`: os clientes com a sessão em cookies (`@supabase/ssr`), um por requisição e um para o proxy.
  - `conta.ts`: entrar, criar conta, criar família e sair.
- `src/proxy.ts`: renova a sessão em toda requisição e manda para `/entrar` quem abre a área dos pais sem conta.

## Sessão dos responsáveis

O padrão vem do [Spike B](../../docs/adr/spikes/b-sessao-no-next.md).

- **Telas e ações nunca criam cliente nem usam ids fixos.** Família e responsável vêm de `getSessao()`, que usa o `cache` do React: a página e a Server Action da mesma requisição dividem o mesmo container.
- **Duas defesas na área dos pais.** O `proxy.ts` redireciona quem não entrou, e cada página chama `exigirResponsavel()`. Uma rota nova dos pais entra na lista `ROTAS_DO_RESPONSAVEL` do proxy e chama `exigirResponsavel()`.
- **Acesso decidido pelo `getClaims()`**, que confere a assinatura do token. A sessão anônima é a da criança (ADR-003) e não entra na área dos pais.
- **Cadastro em duas etapas.**
  1. `/criar-conta` cria a conta. Nome e consentimento, com a data, vão para os metadados da conta.
  2. `/criar-familia` chama `create_family` com o nome do cadastro.

  Uma conta sem família sempre volta para `/criar-familia`. Assim o fluxo também funciona com a confirmação de e-mail ligada.
- **Erros viram mensagem.** As Server Actions não deixam o erro chegar como 500. O login errado tem uma mensagem só, que não revela se o e-mail existe.
- **`?voltar=` aceita só caminhos desta origem.** A conferência usa o mesmo leitor de URL do navegador, que trata `/\exemplo.com` e tab ou quebra de linha na URL como `//exemplo.com`.

## Modo demonstração

Sem `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`, a web roda em memória com a Família Souza.

- A área dos pais abre direto com a Ana, e as telas de acesso ficam abertas para serem vistas, sem criar nada.
- As variáveis `NEXT_PUBLIC_*` entram no build: um build sem elas fica em modo demonstração mesmo que existam ao rodar. A CI builda sem variáveis.
- Para buildar em modo demonstração com um `.env.local` presente, deixe as variáveis vazias: `NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= pnpm --filter @taskbot/web build`. O Next não troca uma variável definida, mesmo vazia, pelo valor do arquivo.
