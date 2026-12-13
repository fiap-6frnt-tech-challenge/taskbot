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

- [ ] Merge na `main` publica a web em poucos minutos
- [ ] Uma migração nova na `main` chega ao banco hospedado antes da web; com erro na migração, a web anterior continua no ar
- [ ] Tag `v0.9.0` gera a release com o APK, que instala e abre num Android real ou no emulador
- [ ] Nenhum segredo nos logs da Action

## Cuidados

- A primeira carga do banco hospedado é a [S3-00](./00-migracao-do-supabase-hospedado.md). Sem ela, a web publicada não grava nada.
- A web anterior fica no ar por alguns minutos com o banco já migrado: remover ou renomear coluna pede dois deploys.
- O APK assinado com a chave de debug serve para demonstração; diga isso no README.
