# S1-07 — Web: sessão e autenticação dos responsáveis

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/sessao` |
| **Depende de** | S0-02, S0-06 (Spike B) |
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

- [x] Sem sessão, `/painel` redireciona para `/entrar`
- [x] Dois responsáveis de famílias diferentes não veem os dados um do outro (teste manual com 2 navegadores)
- [x] Modo demonstração continua funcionando sem `.env.local`

## Cuidados

- Nunca usar a `service_role` na web.
- **Rota nova da área dos pais:**
  - entra na lista `ROTAS_DO_RESPONSAVEL` de `apps/web/src/proxy.ts`;
  - a página chama `exigirResponsavel()`, porque o proxy não é a única defesa.
- **Consentimento:**
  - fica nos metadados da conta no Auth (`user_metadata.consentimento`, com `texto` e `aceito_em`), gravado pela Server Action no `signUp`;
  - a conta pode editar os próprios metadados (`updateUser`). Se o S3-03 pedir um registro que a conta não altere, o caminho é uma coluna gravada por RPC (Dev 1).
- **Cadastro em duas etapas** (Conta → Família, como no Figma):
  - `/criar-conta` só cria a conta;
  - `/criar-familia` chama o `create_family` com o nome do cadastro;
  - uma conta sem família sempre volta para `/criar-familia`.
- **Confirmação de e-mail ligada:** o fluxo continua funcionando, porque a família nasce no primeiro login. Só o link de confirmação não abre a sessão, porque ainda não existe a rota com `exchangeCodeForSession`: a pessoa confirma e depois entra com e-mail e senha.
- **Sair** encerra a sessão só neste navegador (`scope: "local"`). O padrão do supabase-js encerraria também a do app.
- **Build do modo demonstração** com um `.env.local` presente: `NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= pnpm --filter @taskbot/web build`. As variáveis vazias têm precedência sobre o arquivo.
- **`/meu-dia` com Supabase** continua quebrando, como antes desta task: usa a Lia de demonstração (`DEMO_CHILD_ID`) até o acesso da criança na web (S3-08).
- **Para o S1-09:**
  - as telas `TelaEntrar`, `TelaCriarConta` e `TelaCriarFamilia` já usam `CampoTexto`, `CaixaDeSelecao` e `Botao`;
  - o layout é provisório (`acesso.module.css`);
  - as Server Actions devolvem uma mensagem por campo (`EstadoDoFormulario.erros`), no texto do Figma ("Use 8 caracteres ou mais. Falta 1.").
