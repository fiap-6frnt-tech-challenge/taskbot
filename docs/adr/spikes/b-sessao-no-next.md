# Spike B — Sessão no Next 16: `@supabase/ssr`, `proxy.ts` e container por requisição

| | |
| --- | --- |
| **Status** | concluído em 2026-12-05 |
| **Task** | [S0-06](../../planejamento/sprint-0-fundacao/06-spikes.md) |
| **Branch** | `spike/sessao-no-next` (descartável; código e saídas do script em `spike/evidencias/`) |
| **Versões** | Next.js 16.4.6 (Turbopack) · `@supabase/ssr` 0.12.7 · supabase-js 2.120.0 · Supabase CLI 3.5.0 · Auth (GoTrue) 2.199.0 · Node 24.14 |
| **Desbloqueia** | [S1-07](../../planejamento/sprint-1-nucleo/07-web-sessao.md), [S2-06](../../planejamento/sprint-2-rotina-e-confirmacao/06-web-fila-de-confirmacao.md) |

## Perguntas e respostas

| Pergunta | Resposta |
| --- | --- |
| `@supabase/ssr` com cookies funciona no `proxy.ts` do Next 16? | **Sim.** O proxy renova o token vencido, grava o cookie novo e protege a área dos pais. |
| Server Components e Server Actions chamam os casos de uso com um container por requisição? | **Sim.** `getSessao()` com o `cache()` do React monta o cliente e as `deps` uma vez por requisição. Página e ação da mesma requisição dividem o mesmo container. |
| O modo demonstração continua funcionando sem variáveis? | **Sim.** O build sem variáveis roda em memória e o proxy só deixa passar. |

## O que foi feito

1. `apps/web/src/infra/supabase.ts` com dois clientes:
   - `clienteDaRequisicao()`, com o `cookies()` do Next, para Server Components e Server Actions;
   - `clienteDoProxy(request, resposta)`, para o proxy.
2. `apps/web/src/proxy.ts`: renova a sessão em toda requisição e manda `/painel` e `/fila` para `/entrar?voltar=…` quando não há responsável logado.
3. `apps/web/src/infra/container.ts`:
   - `getSessao()` devolve `{ demo, deps, responsavel }`;
   - com Supabase, o container é por requisição;
   - sem variáveis, é o container em memória de sempre.
4. Server Actions (`useActionState`):
   - em `modules/acesso`: cadastrar (`signUp` + `create_family`), entrar e sair;
   - em `modules/fila`: aprovar, que chama `approveCompletion` com as `deps` da requisição.
5. As páginas `/painel`, `/fila`, `/meu-dia` e `/` usam `getSessao()`. As da área dos pais conferem o responsável de novo, porque o proxy não é a única defesa.
6. O script `apps/web/spike/sessao-no-next.mjs` testa o `next start` por HTTP.
   - Ele envia os formulários como um navegador sem JavaScript, com os campos ocultos `$ACTION_*` que o React gera.
   - **Modo Supabase: 15/15. Modo demonstração: 3/3.** As saídas estão em `spike/evidencias/`.

## Resultado

**Sessão e proxy**

- No Next 16 o arquivo é `proxy.ts`, com `export async function proxy`. O build mostra "ƒ Proxy (Middleware)".
- No `setAll` do proxy, o cookie novo vai para `request.cookies` e a resposta é recriada com `NextResponse.next({ request })`. Assim, os Server Components da mesma requisição já leem o token renovado.
- Quando o proxy redireciona, ele copia os cookies para a resposta do redirecionamento. Sem isso, o token renovado se perde.
- O acesso é decidido com `getClaims()`, que confere a assinatura. O `getSession()` só lê o cookie.
  - No Supabase local o JWT é HS256, e por isso o `getClaims()` consulta o Auth a cada chamada.
  - Segundo a documentação, com chaves assimétricas (*JWT Signing Keys*) a conferência é local, com o JWKS em cache.
- Uma sessão anônima (a da criança) não entra na área dos pais: o proxy redireciona e a página confere de novo.
- **Renovação:** com um token de 120 s, depois de vencer, o proxy renova, grava o cookie e a página abre com o mesmo responsável.

**Achado: a margem de 90 s do supabase-js**

O supabase-js considera o token vencido 90 s antes do `exp` (`EXPIRY_MARGIN_MS` no auth-js 2.120.0). Com `jwt_expiry = 60`, todo token já nasce "vencido" e o problema aparece assim:

1. Toda chamada renova o token.
2. O proxy renova e passa o token novo adiante.
3. O Server Component vê esse token como vencido e renova de novo, gastando o refresh token que o proxy acabou de receber.
4. O Server Component não pode gravar cookie, então o navegador fica com um refresh token já usado.
5. Passada a janela de reuso (10 s), o Auth recusa com `refresh_token_already_used` e a sessão cai.

As regras que saem daí:

- `jwt_expiry` bem acima de 90 s. O padrão de 3600 serve.
- O proxy precisa passar em toda rota que lê a sessão. O `matcher` só exclui arquivos estáticos. Assim o Server Component nunca é quem renova.

**Container por requisição**

- `getSessao = cache(async () => …)`: dentro de uma requisição, o Server Component e a Server Action dividem o cliente e as `deps`. Requisições diferentes não dividem nada.
- A Server Action de aprovar grava com o responsável da sessão (`approved_by` = id da Ana) e credita as peças.
- **Id forjado de outra família:** o RLS esconde a linha, o caso de uso não acha a conclusão e lança. A Server Action responde **500**. O dado fica protegido, mas a tela quebra.

**Formulários**

- As Server Actions funcionam sem JavaScript: o servidor responde 303 com `Set-Cookie`.
- O login errado tem uma mensagem só ("E-mail ou senha não conferem"), que não revela se o e-mail existe.
- O `?voltar=` aceita só caminhos internos. Além de `//`, é preciso recusar `/\`, que o navegador lê como `//` (`/\exemplo.com` vira `http://exemplo.com/`). A primeira versão do spike deixava esse caso passar; foi corrigida e o script cobre.
- **Cadastro e confirmação de e-mail:**
  - O `signUp` pelo cliente SSR grava cookies do PKCE (`…-code-verifier`), usados pelo link de confirmação.
  - No local a confirmação está desligada (`enable_confirmations = false`), e o `create_family` logo depois do `signUp` funciona.
  - No projeto hospedado a confirmação vem ligada por padrão. Lá o `signUp` não devolve sessão e o `create_family` falharia por falta de `auth.uid()`.

**Modo demonstração**

- Sem variáveis, `getSessao()` devolve o container em memória (um só por processo) e o responsável de demonstração, e o proxy só deixa passar.
- As variáveis `NEXT_PUBLIC_*` entram no build. Um build feito sem elas fica em modo demonstração mesmo que as variáveis existam ao rodar. A CI builda sem variáveis; o deploy precisa buildar com elas.
- O estado em memória é do processo: uma aprovação no modo demonstração vale para todos os visitantes até o servidor reiniciar.

## Decisão

1. **`@supabase/ssr` com dois clientes de servidor:**
   - um por requisição (Server Components, Server Actions e Route Handlers);
   - um no `proxy.ts`, que renova a sessão e protege a área dos pais.

   O cliente de navegador (`createBrowserClient`) fica para quando uma tela precisar de Realtime.
2. **`getSessao()` com `cache()` é o único ponto de composição na web.** Telas e ações nunca criam cliente nem usam `DEMO_*`: família e responsável vêm da sessão.
3. **Acesso por `getClaims()`**, com uma segunda conferência na página (`redirect`). O proxy não é a única defesa.
4. **Modo demonstração** = container em memória quando não há variáveis, decidido no build.

## Plano B

- Não foi preciso. Se uma versão futura do Next ou do `@supabase/ssr` impedir o proxy de renovar, o caminho é este:
  - o cliente do navegador renova a sessão (`autoRefreshToken`);
  - o servidor só lê;
  - a área dos pais se protege só na página.

## Consequências para as próximas tasks

- **S1-07:**
  - trazer `infra/supabase.ts`, `proxy.ts` e `getSessao()` no formato do spike, e remover `DEMO_*` das telas dos pais;
  - as Server Actions convertem erros do domínio em mensagem, em vez de deixar o 500;
  - cadastro com confirmação de e-mail: guardar nome e família em `options.data` no `signUp` e criar a família na rota de confirmação (`exchangeCodeForSession`) ou no primeiro login. A outra saída é desligar a confirmação, uma decisão de produto que precisa ser registrada;
  - o `?voltar=` recusa `//` e `/\`;
  - não usar `jwt_expiry` abaixo de 90 s em nenhum ambiente;
  - o `matcher` do proxy cobre tudo, menos os arquivos estáticos.
- **S2-06:** a ação de aprovar trata `ja_aprovada_ou_inexistente` e a conclusão que não está mais na fila com uma mensagem, não com erro.
- **Projeto hospedado:** conferir se as chaves assimétricas (*JWT Signing Keys*) estão ligadas, para o `getClaims()` não consultar o Auth a cada requisição.
- **CI e deploy:** a CI segue buildando sem variáveis (modo demonstração). O deploy builda com as variáveis do projeto.
