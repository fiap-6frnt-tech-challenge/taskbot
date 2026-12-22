# TaskBot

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

Antes de `supabase test db`, rode `pnpm dlx supabase db reset`: alguns testes contam o extrato inteiro e falham com uma família no banco.

### Testes com o banco

Com o Supabase local rodando:

```bash
pnpm dlx supabase test db   # pgTAP: migrações, políticas e RPCs (transacionais, o banco não muda)
pnpm test:integracao        # adaptador real com clientes separados: isolamento, papéis, repetição, concorrência, PIN e Realtime
pnpm test:e2e               # Playwright na web contra o Supabase local: build com o banco local, entrar, painel e tarefa
```

Os testes de integração ficam em `packages/supabase-adapter/test/integracao/`. Eles leem a URL e a chave com `supabase status`, só rodam contra o Supabase local, criam famílias e contas próprias e as apagam no fim. Cada teste traz o código do ADR que ele cobre (P01 a P15 no [ADR-003](docs/adr/0003-acesso-da-crianca.md), C01 a C18 no [ADR-004](docs/adr/0004-consistencia.md)). Na CI, o job `Integração com o Supabase` roda os dois em todo PR.

## Como contribuir

Cada task do [planejamento](docs/planejamento/README.md) é uma issue no [board do projeto](https://github.com/orgs/fiap-6frnt-tech-challenge/projects/3), com as colunas Backlog, Em andamento, Em revisão e Feito.

A `main` é protegida. Toda mudança entra por PR e só é mergeada com 1 aprovação e os checks da CI verdes (`Lint, typecheck e testes`, `Build web`, `Build mobile` e `Build storybook`). Push direto e force-push na `main` são recusados.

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
