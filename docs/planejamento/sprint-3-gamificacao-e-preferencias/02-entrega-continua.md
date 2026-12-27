# S3-02 — Entrega contínua: web, APK e keep-alive

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/entrega-continua` |
| **Depende de** | S1-07, S3-00, S3-01 |
| **Desbloqueia** | S4-01, S4-03, S4-09 |

## Contexto

O briefing pede automatizar a publicação da web ou um artefato de versão, e documentar como o mobile é distribuído (p. 30). Não há contas pagas.

## Implementação

1. **Web (Vercel Hobby):** workflow `deploy-web.yml` em push na `main` com a Vercel CLI (`vercel pull`, `vercel build --prod`, `vercel deploy --prebuilt --prod`), secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID`; variáveis públicas do Supabase no projeto da Vercel.
   - **Banco antes da web:** um job anterior roda `supabase db push` no projeto hospedado (secrets `SUPABASE_ACCESS_TOKEN` e `SUPABASE_DB_PASSWORD`). Se ele falhar, a web não publica.
   - Depois do primeiro deploy, o endereço da web entra em *Site URL* e *Redirect URLs* do Supabase e em `EXPO_PUBLIC_WEB_URL`.
2. **APK Android:** workflow `release.yml` em tag `v*`: Java 17, `expo prebuild --platform android`, `./gradlew assembleRelease` com cache do Gradle, APK anexado à GitHub Release; variáveis `EXPO_PUBLIC_SUPABASE_*` como variáveis do repositório.
3. **Keep-alive:** workflow agendado a cada 3 dias com uma consulta leve ao Supabase de demonstração (evita a pausa do plano Free).
4. Plano B do APK documentado: EAS Build gratuito ou build local (`npx expo run:android --variant release`).

## Validação

- [ ] Merge na `main` publica a web em poucos minutos: o workflow publicou https://taskbot-beta.vercel.app em 27/12, disparado à mão a partir de `dev2-web/documentacao-de-produto` (execução 52169963700). Falta ver o gatilho do merge
- [ ] Uma migração nova na `main` chega ao banco hospedado antes da web; com erro na migração, a web anterior continua no ar: em 27/12, cada falha no job do banco deixou a publicação na Vercel sem rodar. Falta uma migração nova de verdade
- [ ] Tag `v0.9.0` gera a release com o APK, que instala e abre num Android real ou no emulador
- [x] Nenhum segredo nos logs da Action: na execução 52169963700, sem `sbp_`, JWT, `sb_secret` nem senha na URL do pooler; token e senha aparecem como `***`

## Cuidados

- A primeira carga do banco hospedado é a [S3-00](./00-migracao-do-supabase-hospedado.md). Sem ela, a web publicada não grava nada.
- A web anterior fica no ar por alguns minutos com o banco já migrado: remover ou renomear coluna pede dois deploys.
- O APK assinado com a chave de debug serve para demonstração; diga isso no README.
- **Arquivos:** `.github/workflows/deploy-web.yml`, `release.yml` e `keep-alive.yml`, `apps/web/vercel.json`, `android.package` no `apps/mobile/app.json`, `.vercel/` no `.gitignore` e a seção "Entrega contínua" do README, com os secrets e variáveis a configurar.
- **Configure os secrets só depois da S3-00.** Com eles no lugar, o próximo merge na `main` aplica todas as migrações pendentes no hospedado sem o `--dry-run` e sem a conferência do Auth que a S3-00 faz.
- **CLI 3 do Supabase:** `db push`, `migration list` e `db dump` agem no banco **local** sem `--remote`. Sem `--yes`, a CLI recusa mudar o hospedado num terminal sem interação. Os comandos da S3-00 foram corrigidos junto.
- **O runner do GitHub não tem IPv6**, e o endereço direto do banco (`db.<ref>.supabase.co`) no plano Free só tem IPv6. Os cinco primeiros deploys depois do merge falharam com "IPv6 is not supported on your current network". Por isso o job do banco roda `supabase link`, que grava o endereço do pooler (IPv4, modo sessão, porta 5432) em `supabase/.temp/pooler-url`, e o `db push` usa `--remote=<url do pooler com a senha>`. A senha vai codificada para URL (`jq @uri`) e mascarada com `::add-mask::`, porque o GitHub só esconde o valor original do secret.
- O `link` roda sem a senha (só com o token) e a senha só existe no passo do `db push`. Numa máquina com IPv6, `--remote=<ref>` funciona sem o pooler.
- **Keep-alive pela API de gerenciamento:** a chave publicável não lê nenhuma tabela (o `anon` não tem permissão em `public`, e o `seguranca.test.sql` confere isso). Por isso o workflow usa `supabase db query --remote=<ref> --read-only "select 1"`, que executa no Postgres só com o token. O plano Free pausa o projeto depois de 7 dias sem atividade, e o GitHub desliga agendamentos depois de 60 dias sem atividade no repositório.
- **Sem configuração, nada fica vermelho:** o deploy e o keep-alive terminam com um aviso. O APK sai no modo demonstração, com um alerta no log.
- **O Root Directory e as variáveis `NEXT_PUBLIC_*` vêm do projeto na Vercel**, pelo `vercel pull`. O token vai por `--token`, e o GitHub mascara o valor nos logs.
- **Projeto na Vercel criado pela CLI** (`project create` e `project update`), sem Git conectado. O `vercel link` cria um `.env.local` na raiz com um `VERCEL_OIDC_TOKEN` e acrescenta `.vercel` e `.env*` ao `.gitignore`; o `.env*` vem depois do `!.env.example` e passaria a ignorá-lo. O arquivo e as duas linhas foram apagados.
- **Site URL e Redirect URLs pela CLI** (26/12, com `https://taskbot-beta.vercel.app`, o domínio que a Vercel reservou): `config push --remote=<ref> --workdir <pasta>` com um `config.toml` temporário, nunca o do repositório. Chave ausente no arquivo aparece com o valor padrão (login anônimo desligado, senha de 6): declare também as que o `config diff` lista como `remote_only`, com os valores do hospedado, e só envie quando o diff mostrar apenas as mudanças desejadas.
- **`vercel build` não roda no Windows sem o modo de desenvolvedor:** falha com `EPERM` ao criar links simbólicos. Para testar antes do merge, rode num container Linux (`node:22`) com uma cópia do repositório, sem montar o `node_modules` do Windows.
- **`apps/web/vercel.json` desliga os deploys pelo Git.** Se alguém ligar o repositório na Vercel, ela publicaria a cada push sem esperar o banco.
- **Merge só de `docs/` ou `.md` não publica.** Para forçar, rode o workflow à mão (*Actions → Deploy da web → Run workflow*).
- **`android.package` é `com.taskbot.app`.** O prebuild na CI precisa dele. Trocar depois instala outro app no aparelho, em vez de atualizar.
- A versão do APK vem da tag (`v0.9.0` → `0.9.0`), e o `versionCode`, do número da execução do workflow, que só cresce.
- O APK traz `arm64-v8a` (celulares atuais) e `x86_64` (emulador): metade do tempo de compilação nativa das quatro arquiteturas. Celulares de 32 bits ficam de fora.
- O prebuild local troca os scripts `android` e `ios` do `apps/mobile/package.json`. Não commite essa mudança. A pasta `android/` já está no `.gitignore`.
- **Build local do APK não foi feito nesta task:** com 8 GB de RAM ele passou de 40 minutos só até o bundle JS. A prova do APK é a release da tag `v0.9.0` no Actions.
- **Secrets cadastrados pelo `gh secret set` via stdin no Windows chegaram alterados à CI** ("Invalid access token format" e senha recusada), embora o valor estivesse certo. Use o navegador ou `gh secret set <nome> --body <valor>`.
- **Vercel Hobby:** há relatos de deploy recusado (`TEAM_ACCESS_REQUIRED`) quando o autor do commit não é o dono da conta, sempre com repositório privado. Se acontecer no primeiro deploy, o erro aparece no passo "Publicar", e a web anterior continua no ar.
