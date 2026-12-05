# Spike A — Sessão da criança: login anônimo + PIN

| | |
| --- | --- |
| **Status** | concluído em 2026-12-05 |
| **Task** | [S0-06](../../planejamento/sprint-0-fundacao/06-spikes.md) |
| **Branch** | `spike/sessao-da-crianca` (descartável; código e capturas em `spike/evidencias/`) |
| **Versões** | Supabase CLI 3.5.0 · Postgres 17.12 · Auth (GoTrue) 2.199.0 · Realtime 2.181.0 · supabase-js 2.120.0 · Expo SDK 58.1 (Expo Go) · React Native 0.88.1 · expo-sqlite 58.0.18 · emulador Pixel 6a com Android 17 |
| **Alimenta** | [S0-05](../../planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md) (ADR-003 e ADR-004) |
| **Desbloqueia** | [S1-02](../../planejamento/sprint-1-nucleo/02-rls-acesso-e-rpcs.md), [S2-01](../../planejamento/sprint-2-rotina-e-confirmacao/01-testes-de-integracao.md), [S2-02](../../planejamento/sprint-2-rotina-e-confirmacao/02-alertas-e-tempo-real.md), [S2-03](../../planejamento/sprint-2-rotina-e-confirmacao/03-app-acesso-e-perfis.md) |

## Perguntas e respostas

| Pergunta | Resposta |
| --- | --- |
| A decisão de 28/11 (login anônimo + vínculo por PIN) funciona com RLS? | **Sim.** A criança lê só os próprios dados e escreve só pelas RPCs dela. Para isso, todas as políticas atuais precisam declarar o papel (achado principal, abaixo). |
| O Realtime respeita os papéis? | **Sim.** Cada sessão recebe só os eventos que o RLS deixa ler. |
| O cliente Supabase no Expo guarda a sessão da criança? | **Sim.** Com o `localStorage` do `expo-sqlite`, a sessão sobrevive a fechar o app à força. |
| Quais são os limites? | **Taxa:** 30 logins anônimos por hora por IP no projeto hospedado (ajustável). **Validade:** no plano Free a sessão do Auth não expira. Quem dá a validade é o `child_sessions.expires_at`. **Usuários:** cada troca cria um usuário anônimo que ninguém apaga. |
| O plano B (Edge Function) é necessário? | **Não.** Nenhum bloqueio apareceu. |

## O que foi feito

1. Uma migração de spike (`supabase/migrations/20261205000000_spike_sessao_da_crianca.sql`) sobre o esquema atual:
   - tabela `child_sessions`;
   - funções `is_guardian()`, `current_child_id()` e `current_family_id()`, esta valendo também para a criança;
   - políticas por papel;
   - `sign_in_child` e `sign_out_child`;
   - `set_child_pin` só para responsável;
   - duas RPCs para provar a separação: `submit_task` (criança) e `approve_completion` (responsável).
2. O script `supabase/spike/sessao-da-crianca.mjs`, com 28 verificações contra o Supabase local. Ele se recusa a rodar com uma URL que não seja local. Resultado: **28/28** depois de `supabase db reset`.
3. No app, o cliente com sessão persistida (`apps/mobile/src/infra/supabase.ts`) e uma aba "Acesso" com o fluxo inteiro:
   - o responsável entra;
   - "entregar para a criança";
   - PIN;
   - tarefas que a sessão lê;
   - "tentar aprovar";
   - sair.

   O `supabase/spike/semear-app.mjs` cria a Família Souza no banco local.
4. Fluxo percorrido no emulador. As capturas estão em `spike/evidencias/`:
   - 1: a responsável lê as 3 tarefas da família;
   - 2: a sessão anônima não lê nada, e o PIN errado mostra "4 tentativas restantes";
   - 3: com o PIN do Theo, a mesma sessão (mesmo `uid`) lê só a tarefa dele;
   - 4: "tentar aprovar" é recusado com `so_responsavel`;
   - 5: fechar e reabrir o app mantém a sessão do Theo;
   - 6: sair volta ao login.

## Resultado

**Sessão e PIN**

- O `signInAnonymously()` gera uma sessão com papel `authenticated` e o claim `is_anonymous`. O banco não separa a criança pelo papel do Postgres. Quem separa são os dados: a sessão só vira "da criança" quando existe uma linha válida em `child_sessions`.
- Antes do PIN, a sessão anônima não lê nada, nem o hash do PIN em `child_pins`.
- O `sign_in_child` **devolve um resultado** (`{ ok, motivo, tentativas_restantes, bloqueado_ate }`) em vez de lançar erro no PIN errado. Um `raise` desfaria o incremento de `failed_attempts` junto com a transação. Erros de uso indevido (sem sessão, sessão que não é anônima) continuam lançando.
- As tentativas são contadas **por criança, no banco**, com `select … for update` na linha do PIN. Abrir outra sessão anônima não zera o contador.
- Depois de 5 erros, nem o PIN certo entra durante 15 minutos. O PIN certo zera o contador.
- Uma sessão de responsável não é rebaixada para criança (`sessao_nao_anonima`).

**RLS**

- **Achado principal:** quando `current_family_id()` passa a valer também para a criança, toda política que só compara a família passa a valer para ela. No esquema atual, a criança teria "acesso total" às tabelas da família e leria o nome e o e-mail dos responsáveis (`guardians`).
- No spike, as políticas do responsável passaram a exigir `is_guardian()` e as da criança usam `current_child_id()`. Com isso:
  - a criança lê só as próprias tarefas e conclusões;
  - não vê a irmã nem outra família;
  - não lê os e-mails dos responsáveis.
- A escrita da criança é só por RPC:
  - `submit_task` funciona na própria tarefa e é recusada na da irmã. Repetir a chamada devolve a mesma conclusão: repetir não repete o efeito.
  - `approve_completion` lança `so_responsavel`.
  - Um `update` direto atinge 0 linhas.
  - A criança não cria tarefa nem troca o PIN.
- O `create_family` falha para a sessão anônima, mas **por acaso**: `guardians.email` é `not null` e o usuário anônimo não tem e-mail. O mesmo vale para o `accept_invite`. Isso não pode depender de uma coluna; precisa de uma checagem explícita.
- **Concorrência:** de duas aprovações simultâneas da mesma conclusão, só uma passa. A guarda é `update … where status = 'aguardando' returning`. A outra recebe `ja_aprovada_ou_inexistente`. Isso confirma o desenho do ADR-004.

**Validade e limpeza**

- Renovar o token mantém o vínculo, porque o `auth.uid()` não muda.
- No plano Free o refresh token não expira. O limite de tempo e de inatividade da sessão do Auth é recurso dos planos pagos. A validade da sessão da criança é, portanto, só o `child_sessions.expires_at` (12 horas no spike).
- Vencido o vínculo, o token continua válido, mas a sessão volta a não ler nada. O app precisa reconhecer esse estado e voltar para "Quem vai usar?".
- O `sign_out_child()` desfaz o vínculo, e o `signOut()` encerra a sessão anônima.
- Cada "entregar para a criança" cria um usuário anônimo novo em `auth.users`, e o Supabase não apaga anônimos sozinho. Depois dos testes, o banco local tinha 43 deles.

**Taxa de login anônimo**

- No projeto hospedado, o padrão é 30 logins anônimos por hora por IP, ajustável em *Authentication → Rate Limits*. A documentação do Supabase recomenda CAPTCHA (Turnstile) no login anônimo.
- No Supabase local o limite não foi aplicado: o Auth local não recebe o cabeçalho com o IP de origem. O script registra isso como informação, não como falha.
- Para o uso previsto (um aparelho por família, algumas trocas por dia), 30 por hora sobra. O risco são muitas famílias atrás do mesmo IP, como a rede de uma escola ou o NAT da operadora.

**Realtime**

- `postgres_changes` respeita o RLS: a responsável recebe os eventos da família, o Theo só os dele, e outra família nada.
- Logo depois de subir o Supabase, o primeiro canal perdeu os eventos dos primeiros segundos (partida a frio). Um diagnóstico isolado (`supabase/spike/realtime-debug.mjs`) recebeu tudo em seguida. Esperar o estado `SUBSCRIBED` e recarregar os dados ao assinar evita perder o que chegou antes.

**App (Expo)**

- Sessão no `localStorage` do `expo-sqlite` (`import "expo-sqlite/localStorage/install"`): fechar o app à força e reabrir mantém o mesmo `uid` e o mesmo perfil.
- O `AppState` liga e desliga a renovação do token (`startAutoRefresh` / `stopAutoRefresh`).
- Não chamar o Supabase com `await` dentro do callback de `onAuthStateChange`, porque isso trava o cliente. O spike adia a chamada com `setTimeout`.
- A sessão anônima não lê a lista de crianças. A lista de "Quem vai usar?" precisa ser guardada no aparelho enquanto o responsável está logado. O spike guarda nome e id.
- O container atual do app (`src/infra/container.ts`) cria um **segundo** cliente Supabase, sem a sessão. Além disso, as telas usam os ids de demonstração (`DEMO_CHILD_ID`, `DEMO_FAMILY_ID`). Com as variáveis do Supabase, "Meu dia" e "Painel" quebram com `invalid input syntax for type uuid: "crianca-lia"`.

## Decisão

1. **Manter a decisão de 28/11:** o responsável entrega o aparelho, o app abre uma sessão anônima e `sign_in_child(child, pin)` vincula a sessão ao perfil em `child_sessions`. Sem Edge Function.
2. **Papel pelos dados:**
   - `is_guardian()` é uma linha em `guardians`;
   - `current_child_id()` é uma linha válida em `child_sessions`;
   - `current_family_id()` vale para os dois.

   **Toda política declara o papel.** Nenhuma compara só a família.
3. **PIN:**
   - `sign_in_child` devolve um resultado em vez de lançar erro;
   - o contador é por criança, com `for update`;
   - 5 erros dão 15 minutos de bloqueio;
   - o PIN certo zera o contador.
4. **Validade:** `child_sessions.expires_at` é a validade da sessão da criança (12 horas). O app trata o vínculo vencido como volta à lista de perfis.
5. **Um cliente Supabase por app**, com a sessão persistida, injetado no container. As telas recebem `childId` e `familyId` da sessão, nunca de constantes.

## Plano B

- **Edge Function que cria um usuário por criança.** Não foi necessária. Ela passa a valer se o login anônimo for desligado ou limitado no projeto, ou se o limite por IP atingir famílias atrás do mesmo IP e subir o limite não bastar. Também vale se a criança precisar entrar sem o responsável no aparelho.
- Antes do plano B, os passos mais baratos são subir o limite em *Rate Limits* e ligar o Turnstile.

## Consequências para as próximas tasks

- **S0-05:**
  - ADR-003 aceito com os achados acima;
  - o texto do Figma sobre o PIN muda ("ele troca o PIN", não "vê");
  - ADR-004: a guarda de status está validada.
- **S1-02:**
  - trazer da migração do spike as funções de papel e o padrão das políticas, com uma política por papel em cada tabela;
  - `create_family` e `accept_invite` recusam a sessão anônima de forma explícita (`is_anonymous`);
  - `sign_in_child` devolve um resultado, e os erros de uso indevido seguem como `P0001` com código;
  - limpeza dos usuários anônimos sem vínculo válido, com o Supabase Cron (`pg_cron`).
- **S2-01:** as 28 verificações do script viram testes de integração, incluindo "a criança não lê X" para cada tabela.
- **S2-02:** no Realtime, esperar `SUBSCRIBED` e recarregar os dados ao assinar.
- **S2-03:**
  - o container usa o mesmo cliente da sessão (o de `infra/supabase.ts`);
  - `childId` vem da sessão, não de `DEMO_*`;
  - a lista de perfis é guardada no aparelho no login do responsável;
  - vínculo vencido volta a "Quem vai usar?";
  - as mensagens de PIN errado e de bloqueio usam `motivo`, `tentativas_restantes` e `bloqueado_ate`.
- **Projeto hospedado:** conferir o login anônimo ligado, o limite em *Rate Limits* e o Turnstile.
