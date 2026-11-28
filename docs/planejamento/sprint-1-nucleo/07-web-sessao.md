# S1-07 — Web: sessão e autenticação dos responsáveis

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/sessao` |
| **Depende de** | S0-04, S0-08 (Spike B) |
| **Desbloqueia** | S1-09, S2-05 a S2-08, S3-02 |

## Contexto

`apps/web/src/infra/container.ts` cria um cliente Supabase sem sessão, compartilhado pelo processo, e as telas usam IDs fixos (`DEMO_FAMILY_ID`). O briefing exige login de responsável com e-mail e senha (p. 26).

## Implementação

1. `@supabase/ssr`: cliente de servidor por requisição (cookies) e de navegador; `proxy.ts` (Next 16) renovando a sessão e protegendo `(pais)`.
2. Container por requisição: `getDeps()` monta `createSupabaseDeps(client)` com o usuário da sessão; o modo demonstração (sem variáveis) continua.
3. Server Actions para cadastrar, entrar, sair e criar família (`create_family`), com erro amigável e sem revelar se o e-mail existe.
4. Remover `DEMO_*` das telas dos pais: família e responsável vêm da sessão.
5. Consentimento do responsável no cadastro ("sou responsável legal e aceito a política de privacidade"), guardado com data.

## Validação

- [ ] Sem sessão, `/painel` redireciona para `/entrar`
- [ ] Dois responsáveis de famílias diferentes não veem os dados um do outro (teste manual com 2 navegadores)
- [ ] Modo demonstração continua funcionando sem `.env.local`

## Cuidados

- Nunca usar a `service_role` na web.
