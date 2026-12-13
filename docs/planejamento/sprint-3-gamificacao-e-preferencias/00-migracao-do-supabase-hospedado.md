# S3-00 — Migração do Supabase hospedado

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 0.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/supabase-hospedado` |
| **Depende de** | S2-08 e as demais tasks com migração, todas na `main` |
| **Desbloqueia** | S3-01, S3-02 |

## Contexto

As migrações só foram aplicadas no Supabase local. Em 13/12, o projeto hospedado não tinha nenhuma das tabelas consultadas (`children`, `tasks`, `alerts` e outras). O login anônimo estava desligado e a confirmação de e-mail, ligada: o contrário do que o [ADR-003](../../adr/0003-acesso-da-crianca.md) pede. Sem esta task, a web publicada e o APK abrem, mas não gravam nada, e a criança não entra com o PIN. Por isso ela é a primeira do sprint: a conta do avaliador (S3-01) e o primeiro deploy (S3-02) usam este banco.

O que falta aplicar em 13/12, em ordem:

| Migração | O que traz |
| --- | --- |
| `20261128000000_init.sql` | Esquema inicial e RLS por família |
| `20261205000000_v2_enums.sql` e `20261205000001_v2.sql` | Ocorrências, extrato, alertas, conquistas e sessão da criança |
| `20261206000000_rls_e_rpcs.sql` | RLS por papel, RPCs e limpeza diária dos usuários anônimos |
| `20261207000000_alertas_e_tempo_real.sql` | Alertas, tempo real e aviso de compromisso de amanhã |
| `20261207000001_adapter_v2.sql` | Ajustes para o adaptador v2 |
| `20261209000000_edicao_so_hoje.sql` | Edição "Só hoje" |
| `20261212000000_remove_colunas_v1.sql` | Remove as colunas do v1 |
| `20261213000000_robo_da_crianca.sql` | Nome e cor do robô (S2-08) |

Migrações criadas depois entram junto: vale a pasta `supabase/migrations` da `main`.

## Implementação

1. **Preparar:** `main` atualizada e CI verde. No Supabase local, `supabase db reset` (apaga os dados locais), `supabase test db` e `pnpm test:integracao`, para provar que tudo aplica do zero.
2. **Conectar**, com uma conta que tenha acesso à organização do time:
   ```bash
   pnpm dlx supabase login
   pnpm dlx supabase link --project-ref <ref-do-projeto>   # Project Settings → General
   ```
   Se o `pnpm` não estiver no PATH, use `corepack pnpm dlx supabase …`.
3. **Simular:** `supabase migration list` e `supabase db push --dry-run`. A lista precisa bater com a pasta de migrações.
4. **Aplicar:** `supabase db push`, sem `--include-seed`.
5. **Auth, no painel do Supabase:**
   - login anônimo ligado;
   - confirmação de e-mail desligada;
   - senha mínima de 8 caracteres;
   - `taskbot://**` em *Redirect URLs* (o endereço da web entra na S3-02, quando ela for publicada);
   - limite de logins anônimos conferido em *Rate Limits*.
6. **Variáveis:** o mesmo projeto em `apps/web/.env.local` e `apps/mobile/.env`. As da Vercel e do GitHub Actions ficam na S3-02.

## Validação

- [ ] `supabase migration list` mostra as mesmas migrações no local e no hospedado
- [ ] `cron.job` tem `limpar-anonimos` e `alertas-agenda-amanha`
- [ ] A publicação `supabase_realtime` tem `task_completions`, `redemptions` e `alerts`
- [ ] Na web, apontando para o hospedado: criar conta, família com dois filhos, convite aceito e um compromisso na agenda
- [ ] No app: a criança entra com o PIN e vê o compromisso no Meu dia; a tarefa enviada chega à fila da web sem recarregar
- [ ] Uma conta de outra família não vê nenhum desses dados

## Cuidados

- **Migrações que chegarem depois** são aplicadas pelo deploy da S3-02. O `db push` aplica só o que falta, e rodar de novo não repete nada.
- **Migração aplicada não se edita.** Qualquer ajuste vira um arquivo novo.
- **Se já houver dados**, faça `supabase db dump --data-only -f <arquivo>` antes: o plano Free não tem backup automático e a `remove_colunas_v1` apaga colunas. O arquivo fica fora do repositório.
- **Não use `supabase config push`:** o `config.toml` tem os valores do ambiente local (`localhost` e limites altos para os testes).
- A senha do banco e o token do CLI ficam no cofre do time. Só dados fictícios no projeto hospedado.
