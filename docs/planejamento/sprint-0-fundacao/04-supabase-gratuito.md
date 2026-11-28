# S0-04 — Supabase gratuito e ambiente local

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/supabase` |
| **Depende de** | — |
| **Desbloqueia** | S0-08, S1-01, S1-07 |

## Contexto

Web e mobile precisam do mesmo estado persistido (briefing p. 25). Hoje só existe `supabase/config.toml` mínimo e a migração inicial; ninguém tem um projeto no ar.

## Implementação

1. **Projeto de demonstração** no plano Free, região **South America (São Paulo)**, conta da organização do time (nunca conta pessoal com dados reais).
2. **Auth:** e-mail e senha ligados; confirmação de e-mail **desligada** neste projeto (o SMTP padrão tem limite baixo de envios); senha mínima de 8 caracteres; login anônimo ligado (acesso da criança, decisão aceita em 28/11).
3. **Ambiente local:** `pnpm dlx supabase start` (Docker) e `supabase db reset` aplicando `supabase/migrations`. Completar o `config.toml` (auth, portas, `site_url` da web e do app).
4. **Variáveis:** atualizar o `.env.example` com `NEXT_PUBLIC_SUPABASE_*`, `EXPO_PUBLIC_SUPABASE_*` e a instrução de onde copiar (Project Settings → API). A `service_role` nunca vai para os apps nem para o repositório.
5. **README:** seção "Supabase local" com os comandos.

## Validação

- [ ] `supabase start` + `db reset` funcionam na máquina dos 3 devs
- [ ] Web e app sobem apontando para o Supabase local e para o de demonstração
- [ ] Nenhuma chave no repositório (`git grep -i "service_role"` vazio)

## Cuidados

- Projeto Free é pausado após 7 dias sem uso: o keep-alive entra no S3-02. Até lá, alguém usa o projeto pelo menos 1 vez por semana.
- Guarde a senha do banco num cofre do time, fora do repositório.
