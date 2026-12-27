# TaskBot

[![CI](https://github.com/fiap-6frnt-tech-challenge/taskbot/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/fiap-6frnt-tech-challenge/taskbot/actions/workflows/ci.yml) · [Execuções bem-sucedidas da CI na main](https://github.com/fiap-6frnt-tech-challenge/taskbot/actions/workflows/ci.yml?query=branch%3Amain+event%3Apush+is%3Asuccess)

Rotina, autonomia e agenda escolar para famílias. Cada tarefa feita com autonomia vira uma peça do robô da criança.
Hackathon Pós Tech FRNT · Fase 5 · tema Parenting Tools.

Planejamento dos 40 dias: [docs/planejamento](docs/planejamento/README.md).

## Estrutura (monorepo pnpm + Turborepo)

```
apps/
  web/                 Next.js (App Router): área da criança e área dos pais
  mobile/              React Native com Expo (Expo Router)
  storybook/           Documentação do Design System (Storybook)
packages/
  domain/              Entidades, portas e casos de uso (Clean Architecture, sem UI)
  design-tokens/       Paleta "Laboratório aurora", fontes, raios, alvos de toque, movimento
  supabase-adapter/    Implementação das portas do domínio com Supabase
  ui/                  Componentes web (React + CSS Modules só com os tokens)
supabase/
  migrations/          Esquema Postgres com RLS por família
```

Interface: siga o [`DESIGN.md`](./DESIGN.md) (tokens, modos, componentes e como validar contra o Figma).

Auditoria, evidências e pendências: [design e acessibilidade](docs/design-e-acessibilidade.md).

Camadas: `apps` (UI) → casos de uso de `@taskbot/domain` → portas (interfaces) → adaptadores (`supabase-adapter` ou em memória para testes e demonstração).

Nos apps, as telas ficam em módulos por funcionalidade (`src/modules/painel`, `src/modules/fila`, `src/modules/meu-dia`...), e cada módulo expõe só o próprio `index.ts`. O que é comum fica em `src/shared`, e a composição (a escolha do adaptador) em `src/infra`. A CI confere essa regra de dependência com o dependency-cruiser (regras em [`.dependency-cruiser.cjs`](.dependency-cruiser.cjs)), e o diagrama gerado fica em [docs/dependencias.md](docs/dependencias.md).

## Como rodar

Requisitos: Node 20.19+ e pnpm 10.

```bash
pnpm install
pnpm dev:web       # http://localhost:3000
pnpm dev:mobile    # Expo
pnpm dev:storybook # http://localhost:6006
pnpm test          # testes dos casos de uso e dos tokens
pnpm --filter @taskbot/domain test:coverage # cobertura do domínio em packages/domain/coverage/
pnpm typecheck
pnpm lint
pnpm deps:check    # regra de dependência entre pacotes e módulos
pnpm deps:grafo    # atualiza o diagrama de docs/dependencias.md
pnpm build       # build da web (Next.js) e export do mobile (Expo)
```

O Storybook publicado fica em https://fiap-6frnt-tech-challenge.github.io/taskbot/ (workflow `storybook.yml`, com o GitHub Pages ativado).

Sem variáveis do Supabase, web e mobile rodam em **modo demonstração** com a Família Souza (Lia no Ateliê, Theo no Laboratório).

## Supabase local

Requisitos: Docker Desktop em execução, Node 20.19+ e pnpm 10. Na raiz do projeto, execute:

```bash
pnpm dlx supabase start
pnpm dlx supabase db reset
```

O primeiro comando inicia os serviços locais; o segundo recria o banco local e aplica as migrações de `supabase/migrations` e o `supabase/seed.sql`. O reset apaga os dados existentes no banco local.

Copie `.env.example` para `apps/web/.env.local` e `apps/mobile/.env`. Execute `pnpm dlx supabase status` e preencha as variáveis de URL com a **API URL** e as variáveis `*_ANON_KEY` com a chave pública (**publishable** ou **anon**) exibida. Não use a chave `secret` ou `service_role` nos apps nem no repositório.

Na web rodando na mesma máquina, a URL local normalmente é `http://127.0.0.1:54321`. No emulador Android, use `http://10.0.2.2:54321`; em um celular físico, use o IP do computador acessível pela rede, por exemplo `http://192.168.1.20:54321` (o acesso depende da rede e do firewall). Para usar o projeto remoto de demonstração, substitua a URL e a chave pelas do projeto no painel do Supabase.

No PowerShell, se a execução de `pnpm.ps1` estiver bloqueada, use `pnpm.cmd` nos comandos acima. Para encerrar os serviços locais, execute `pnpm dlx supabase stop`.

### Família de exemplo

A Família Souza vem com Lia (Ateliê) e Theo (Laboratório), duas semanas de rotina, três tarefas na fila e um pedido de troca. O PIN dos dois é `1234`.

- **Pela web, em qualquer ambiente:** crie uma conta e, em "Quem faz parte da família?", clique em **Carregar família de exemplo**.
- **Para recomeçar:** Família → **Restaurar dados de exemplo**. Só Lia, Theo e as recompensas de exemplo voltam ao começo.
- **Pelo terminal, só no Supabase local:** `pnpm demo:reset` apaga a família da conta `ana@example.com` e cria tudo de novo. O comando mostra a senha.

### Testes com o banco

Com o Supabase local rodando:

```bash
pnpm dlx supabase test db   # pgTAP: migrações, políticas e RPCs (transacionais, o banco não muda)
pnpm test:integracao        # adaptador real com clientes separados: isolamento, papéis, repetição, concorrência, PIN e Realtime
pnpm test:e2e               # Playwright na web contra o Supabase local: build com o banco local, entrar, painel e tarefa
```

Os testes de integração ficam em `packages/supabase-adapter/test/integracao/`. Eles leem a URL e a chave com `supabase status`, só rodam contra o Supabase local, criam famílias e contas próprias e as apagam no fim. Cada teste traz o código do ADR que ele cobre (P01 a P15 no [ADR-003](docs/adr/0003-acesso-da-crianca.md), C01 a C18 no [ADR-004](docs/adr/0004-consistencia.md)). Na CI, o job `Integração com o Supabase` roda os dois em todo PR.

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

- Não conecte o repositório pelo Git: o [`apps/web/vercel.json`](apps/web/vercel.json) desliga esses deploys para o banco sempre mudar antes da web.
- O `vercel link` cria um `.env.local` na raiz com um `VERCEL_OIDC_TOKEN` e acrescenta `.vercel` e `.env*` ao `.gitignore`. Apague o arquivo e as duas linhas: o `.env*` passa a ignorar o `.env.example`.

Depois do primeiro deploy, coloque o endereço da web em *Site URL* e em *Redirect URLs* (`https://<endereço>/**`, junto com o `taskbot://**`) no Supabase (*Authentication → URL Configuration*) e na variável `EXPO_PUBLIC_WEB_URL`. O APK da tag seguinte já mostra "Criar conta da família".

### Cuidados

- **Migração com erro:** o job do banco falha, a web não é publicada e a versão anterior continua no ar. As migrações rodam uma a uma: se a falha for no meio da lista, as anteriores já ficaram aplicadas (confira com `supabase migration list --remote=<ref>`).
- **Remover ou renomear uma coluna pede dois deploys.** A web anterior fica alguns minutos no ar com o banco já migrado: primeiro a web para de usar a coluna, e só no deploy seguinte a migração a remove.
- **O GitHub desliga workflows agendados** depois de 60 dias sem atividade no repositório. Se o keep-alive parar, reative-o na aba *Actions* ou rode-o à mão.

## Como contribuir

Cada task do [planejamento](docs/planejamento/README.md) é uma issue no [board do projeto](https://github.com/orgs/fiap-6frnt-tech-challenge/projects/3), com as colunas Backlog, Em andamento, Em revisão e Feito.

A proteção da `main` deve exigir PR com 1 aprovação e os seis checks da CI: `Lint, typecheck e testes`, `Integração com o Supabase`, `E2E da web`, `Build web`, `Build mobile` e `Build storybook`. Em *Settings → Branches* (ou em uma ruleset para `main`), um administrador deve configurar esses checks como obrigatórios e restringir push direto e force-push. Os workflows, por si só, não configuram nem comprovam essa proteção; confira-a no repositório após aplicar a regra.

1. Saia da `main` atualizada numa branch do seu track: `dev1-dados/<task>`, `dev2-web/<task>` ou `dev3-app/<task>`. Spikes usam `spike/<nome>` e não entram na `main`.
2. Escreva os commits no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/), com a descrição em português: `tipo(escopo): descrição`.
3. Abra o PR para a `main`. O template pede o arquivo da task, o `Closes #<issue>` (que liga o PR ao card do board e fecha a issue no merge) e o checklist de qualidade.
4. Outro dev revisa. Com a aprovação e a CI verde, faça o merge.

```bash
git checkout main && git pull
git checkout -b dev1-dados/migracao-v2
# ... trabalho ...
git commit -m "feat(supabase): migração v2 com ocorrências, extrato e alertas"
git push -u origin dev1-dados/migracao-v2
gh pr create --base main   # pede título e corpo, já com o template
```

| Tipo | Quando usar |
| --- | --- |
| `feat` | funcionalidade nova |
| `fix` | correção de bug |
| `docs` | documentação, ADRs e planejamento |
| `test` | testes novos ou ajustes em testes |
| `refactor` | mudança de código sem mudar comportamento |
| `style` | formatação, sem mudar a lógica |
| `perf` | melhoria de desempenho |
| `build` | dependências, Turborepo e configuração de build |
| `ci` | workflows do GitHub Actions |
| `chore` | manutenção que não se encaixa nos outros tipos |

O escopo é o pacote, o app ou a área da mudança: `domain`, `supabase`, `web`, `mobile`, `ui`, `design-system`, `storybook`, `adr` ou `planejamento`. Exemplos: `feat(domain): ocorrências de tarefas recorrentes`, `fix(web): foco do teclado na fila de confirmação`, `docs(adr): ADR-001 regras de tarefas`.
