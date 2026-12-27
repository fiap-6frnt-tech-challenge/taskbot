# Qualidade e operação

Como o projeto é testado, publicado e mantido no ar, e o que ele ainda não faz.

## Testes

| Nível | O que cobre | Onde | Como rodar |
| --- | --- | --- | --- |
| Unitário | Regras do domínio, sem banco; tokens e contraste; textos e consultas da web e do app | `packages/*/test`, `apps/*/test` | `pnpm test` |
| Banco (pgTAP) | Migrações, RLS e RPCs, em transações desfeitas no fim | `supabase/tests` | `pnpm dlx supabase test db` |
| Integração | O adaptador real contra o Supabase local: isolamento entre famílias, papéis, repetição, concorrência, PIN e Realtime | `packages/supabase-adapter/test/integracao` | `pnpm test:integracao` |
| E2E | A jornada principal e as exceções, no navegador, com axe nas telas | `apps/web/e2e` | `pnpm test:e2e` |
| Componentes | Histórias com os estados e os modos, com o addon de acessibilidade | `apps/storybook` | `pnpm dev:storybook` |

Os testes de banco, integração e E2E pedem o Supabase local rodando ([como subir](../README.md#supabase-local)).

Os testes de integração ficam em `packages/supabase-adapter/test/integracao/`. Eles leem a URL e a chave com `supabase status`, só rodam contra o Supabase local, criam famílias e contas próprias e as apagam no fim. Cada teste traz o código do ADR que ele cobre (P01 a P15 no [ADR-003](./adr/0003-acesso-da-crianca.md), C01 a C18 no [ADR-004](./adr/0004-consistencia.md)). Na CI, o job `Integração com o Supabase` roda os dois em todo PR.

Cada regra de produto aponta para o teste que a comprova em [regras de tarefas](./regras-de-tarefas.md) e [gamificação](./gamificacao.md).

**O app não tem E2E.** As telas nativas são conferidas à mão, no simulador ou no emulador. Os casos de uso que elas chamam são os mesmos cobertos acima.

## O que a CI confere

O workflow `ci.yml` roda em todo PR e em todo merge na `main`:

| Check | O que roda | Bloqueia o merge |
| --- | --- | --- |
| Lint, typecheck e testes | `lint`, `deps:check`, `typecheck` e `test` | Sim |
| Build web, Build mobile e Build storybook | Os três builds, no modo demonstração | Sim |
| Integração com o Supabase | pgTAP e integração, num banco novo | Sim |
| E2E da web | Playwright; o relatório fica 14 dias como artefato | Sim |

A `main` também pede uma aprovação e recusa push direto e force-push. Os seis checks viraram obrigatórios na [S4-03](./planejamento/sprint-4-qualidade-e-entrega/03-ci-final-e-release.md).

O `storybook.yml` publica o Storybook no GitHub Pages a cada merge que o altera.

## Entrega contínua

| Workflow | Quando roda | O que faz |
| --- | --- | --- |
| `deploy-web.yml` | merge na `main` (menos quando só muda `docs/` ou `.md`) e manual | aplica as migrações novas no Supabase hospedado e, só se der certo, publica a web na Vercel |
| `release.yml` | tag `v*` | executa a CI completa na tag e, se passar, gera o APK e publica a GitHub Release com notas automáticas |
| `keep-alive.yml` | a cada 3 dias e manual | faz uma consulta ao banco hospedado para o plano Free não pausar o projeto |

Enquanto os secrets não estão configurados, o deploy e o keep-alive terminam com um aviso, sem falhar. O APK sai mesmo sem as variáveis, mas abre no modo demonstração.

### Versão do app (APK)

```bash
git checkout main && git pull
git tag v0.9.0
git push origin v0.9.0
```

A release só é publicada depois da CI completa passar no mesmo commit da tag. Tags de pré-lançamento, como `v1.0.0-rc.1`, geram releases marcadas como pré-lançamento. Os relatórios `relatorio-e2e` e `cobertura-dominio` ficam nos artefatos da execução por 14 dias; o relatório do domínio mede `src/`, exceto utilitários de teste, e a meta é 90% de linhas. A meta é informativa: não há limite configurado que faça a CI falhar por cobertura.

A release `v0.9.0` aparece em *Releases* com o arquivo `taskbot-v0.9.0.apk`. A versão do app vem da tag, e o código de versão, do número da execução. Para instalar, abra o arquivo no celular Android e permita a instalação de apps desconhecidos, ou rode `adb install taskbot-v0.9.0.apk` com o emulador ligado.

- **O APK é assinado com a chave de debug do Expo.** Serve para a demonstração e para instalar direto no aparelho, não para a Play Store, e o Play Protect pode mostrar um aviso.
- O APK traz as arquiteturas `arm64-v8a` (celulares atuais) e `x86_64` (emulador). Celulares de 32 bits ficam de fora.

**Plano B**, se o Actions falhar ou demorar demais:

- **Build local** (JDK 17 e Android SDK): `pnpm --filter @taskbot/mobile exec expo run:android --variant release`. O comando gera `apps/mobile/android/` (fora do Git) e instala no aparelho ou emulador conectado. O APK fica em `apps/mobile/android/app/build/outputs/apk/release/`. O prebuild troca os scripts `android` e `ios` do `apps/mobile/package.json`: não commite essa mudança.
- **EAS Build gratuito** (conta no expo.dev, fila mais lenta): crie um `apps/mobile/eas.json` com o perfil abaixo e rode `pnpm dlx eas-cli build --platform android --profile apk` em `apps/mobile`. O primeiro build cria o projeto no expo.dev e grava o `projectId` no `app.json`. As variáveis `EXPO_PUBLIC_*` entram no `env` do perfil.

  ```json
  { "build": { "apk": { "android": { "buildType": "apk" }, "env": { "EXPO_PUBLIC_SUPABASE_URL": "…", "EXPO_PUBLIC_SUPABASE_ANON_KEY": "…" } } } }
  ```

### Configuração (uma vez)

Em *Settings → Secrets and variables → Actions* do repositório (precisa de papel *Admin* no repositório):

| Nome | Tipo | Onde encontrar |
| --- | --- | --- |
| `SUPABASE_ACCESS_TOKEN` | secret | supabase.com → *Account → Access Tokens*, de uma conta da organização do projeto |
| `SUPABASE_DB_PASSWORD` | secret | senha do banco hospedado, no cofre da equipe |
| `SUPABASE_PROJECT_REF` | variável | *Project Settings → General* do Supabase |
| `VERCEL_TOKEN` | secret | vercel.com → *Account Settings → Tokens* |
| `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID` | secret | `.vercel/project.json`, depois do `vercel link`, ou *Settings → General* do projeto e da conta na Vercel |
| `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` | variável | URL e chave **publishable** do projeto hospedado |
| `EXPO_PUBLIC_WEB_URL` | variável | endereço da web publicada |

Na Vercel (plano Hobby):

```bash
pnpm dlx vercel@69 project create taskbot
pnpm dlx vercel@69 project update taskbot --framework nextjs --root-directory apps/web --node-version 22.x
pnpm dlx vercel@69 link --yes --project taskbot     # na raiz; grava os IDs em .vercel/project.json
pnpm dlx vercel@69 env add NEXT_PUBLIC_SUPABASE_URL --environment production --no-sensitive
pnpm dlx vercel@69 env add NEXT_PUBLIC_SUPABASE_ANON_KEY --environment production --no-sensitive
```

- Não conecte o repositório pelo Git: o [`apps/web/vercel.json`](../apps/web/vercel.json) desliga esses deploys para o banco sempre mudar antes da web.
- O `vercel link` cria um `.env.local` na raiz com um `VERCEL_OIDC_TOKEN` e acrescenta `.vercel` e `.env*` ao `.gitignore`. Apague o arquivo e as duas linhas: o `.env*` passa a ignorar o `.env.example`.

Depois do primeiro deploy, coloque o endereço da web em *Site URL* e em *Redirect URLs* (`https://<endereço>/**`, junto com o `taskbot://**`) no Supabase (*Authentication → URL Configuration*) e na variável `EXPO_PUBLIC_WEB_URL`. O APK da tag seguinte já mostra "Criar conta da família".

### Cuidados

- **Migração com erro:** o job do banco falha, a web não é publicada e a versão anterior continua no ar. As migrações rodam uma a uma: se a falha for no meio da lista, as anteriores já ficaram aplicadas (confira com `supabase migration list --remote=<ref>`).
- **Remover ou renomear uma coluna pede dois deploys.** A web anterior fica alguns minutos no ar com o banco já migrado: primeiro a web para de usar a coluna, e só no deploy seguinte a migração a remove.
- **O runner do GitHub não tem IPv6**, e o endereço direto do banco no plano Free só tem IPv6. Por isso o job do banco faz `supabase link` e roda o `db push` pelo pooler (IPv4), com a URL gravada em `supabase/.temp/pooler-url`.
- **A Vercel Hobby só publica commits de quem está na conta**, e o merge pelo GitHub grava um e-mail `noreply`. Por isso o passo "Publicar" roda o `vercel deploy` sem o `.git`, e a publicação fica em nome do dono do token.
- **O GitHub desliga workflows agendados** depois de 60 dias sem atividade no repositório. Se o keep-alive parar, reative-o na aba *Actions* ou rode-o à mão.

## Segurança

Papéis, dados guardados, exclusão, limites contra abuso e o resultado da revisão de 21/12/2026 estão em [segurança e privacidade](./seguranca-e-privacidade.md). Três regras do dia a dia:

- Nenhum segredo entra no repositório. As chaves `NEXT_PUBLIC_*` e `EXPO_PUBLIC_*` são públicas por definição; quem protege os dados é a RLS.
- Tabela ou RPC nova entra com política e com teste de isolamento. O catálogo da integração falha se alguma ficar de fora.
- O banco hospedado só muda por migração, nunca à mão.

## Limitações conhecidas

| Área | Limitação |
| --- | --- |
| Produto | O que as regras preveem e a versão atual não faz: [regras de tarefas](./regras-de-tarefas.md#20-limitações-conhecidas) e [gamificação](./gamificacao.md#19-limitações-conhecidas) |
| Dados | Sem exportação e sem saída de um responsável só: [segurança e privacidade](./seguranca-e-privacidade.md#limitações-conhecidas) |
| Sem internet | As ações não entram em fila. A tela avisa, e a pessoa repete |
| Avisos | Só com a web ou o app aberto. Não há push nem e-mail |
| App | Publicado só como APK de Android, assinado com a chave de debug. Sem Play Store e sem iPhone |
| Hospedagem | Planos gratuitos. O Supabase pausa um projeto parado, e o keep-alive existe para evitar isso |

O que falta para a entrega, com quem depende de quem, está em [Sprint 4, o que falta](./planejamento/sprint-4-qualidade-e-entrega/README.md#o-que-falta-para-finalizar).
