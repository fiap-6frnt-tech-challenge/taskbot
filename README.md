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
supabase/
  migrations/          Esquema Postgres com RLS por família
```

Camadas: `apps` (UI) → casos de uso de `@taskbot/domain` → portas (interfaces) → adaptadores (`supabase-adapter` ou em memória para testes e demonstração).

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
pnpm build       # build da web (Next.js) e export do mobile (Expo)
```

O Storybook publicado fica em https://fiap-6frnt-tech-challenge.github.io/taskbot/ (workflow `storybook.yml`, com o GitHub Pages ativado).

Sem variáveis do Supabase, web e mobile rodam em **modo demonstração** com a Família Souza (Lia no Ateliê, Theo no Laboratório).
Para usar o Supabase, copie `.env.example` para `apps/web/.env.local` e `apps/mobile/.env` e aplique `supabase/migrations`.
