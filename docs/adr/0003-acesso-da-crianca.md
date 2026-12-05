# ADR-003 — Acesso da criança e permissões no backend

| | |
| --- | --- |
| **Status** | aceito |
| **Data** | 2026-12-05 |
| **Autor** | Dev 1 (Dados, segurança e plataforma) |
| **Task** | [S0-05](../planejamento/sprint-0-fundacao/05-adr-acesso-e-consistencia.md) |
| **Briefing** | p. 6 (acesso inicial pelo responsável e acesso da criança no mobile), 11 (vários responsáveis e convite), 26 (autenticação, separação de permissões no backend, isolamento entre famílias, histórico por responsável e minimização de dados), 33 e 34 (cenários de aceite, entre eles o de permissões) |

A validação prática está no [registro do Spike A](./spikes/a-sessao-da-crianca.md), com as versões, o script de 28 verificações e as capturas do fluxo no emulador. Este ADR registra as decisões e o motivo de cada uma. A consistência das ações (guarda de status, chaves únicas e fila por criança) está no [ADR-004](./0004-consistencia.md).

## Status

**aceito** em 28/11/2026 e confirmado pelo [Spike A](./spikes/a-sessao-da-crianca.md) em 05/12/2026.

- As decisões marcadas com ✅ foram aceitas pelo time em 28/11 ([PLANO](../planejamento/PLANO.md#decisões-adr-resumido)): sessão anônima vinculada ao perfil por PIN, limite de tentativas no banco e a Edge Function como plano B.
- As demais vêm do Spike A. Elas detalham a decisão sem mudá-la: papel pelos dados, toda política com o papel declarado, PIN que devolve um resultado, validade de 12 horas e limpeza dos usuários anônimos.
- O plano B não foi necessário.
- Os [pontos para a revisão](#pontos-para-a-revisão) do fim são do Dev 2 (portas do domínio) e do Dev 3 (fluxo no app).

## Contexto

Hoje a criança não tem sessão própria. A migração inicial diz: "Crianças não têm conta: usam um perfil com PIN dentro da sessão de um responsável" (`supabase/migrations/20261128000000_init.sql`). Com isso:

- **O backend não distingue a criança do responsável.** Todas as tabelas têm a política "familia: acesso total" por `current_family_id()`. Com o token do responsável no aparelho, a criança pode aprovar a própria tarefa, mudar o saldo (`children.pieces`), editar tarefas e ler o nome e o e-mail dos responsáveis.
- **O PIN não tem limite.** `verify_child_pin` devolve verdadeiro ou falso e pode ser chamado quantas vezes alguém quiser.
- **Os apps usam constantes.** O app abre direto no Meu dia da Lia, com `DEMO_CHILD_ID` e `DEMO_FAMILY_ID`. A web não tem login (o S1-07 traz, no padrão do [Spike B](./spikes/b-sessao-no-next.md)).

O briefing exige autenticação e separação de permissões **no backend**, isolamento entre famílias, histórico por responsável e minimização de dados (p. 26). O cenário de aceite de permissões pede que a criança não consiga aprovar e que uma família não leia a outra (p. 33 e 34).

Três restrições moldam a decisão:

- **A criança não tem e-mail nem senha.** O e-mail é só do responsável (minimização), e uma senha é difícil para uma criança pequena.
- **O aparelho costuma ser da família.** O responsável entra e, depois, entrega o aparelho para a criança.
- **Custo zero.** Supabase no plano Free, sem recursos pagos do Auth (como limite de tempo e de inatividade da sessão).

## Decisão

Usaremos uma **sessão anônima do Supabase Auth, vinculada ao perfil da criança por PIN** numa RPC, e **políticas RLS que declaram o papel** em toda tabela.

1. **Entrada ✅.**
   - O responsável entra com e-mail e senha, na web e no app.
   - No app, ao tocar em "Entregar para a criança":
     1. o app guarda no aparelho a lista de perfis (id, nome e cor do robô);
     2. encerra a sessão do responsável (`signOut`), e o token dele sai do aparelho;
     3. abre uma sessão anônima (`signInAnonymously`);
     4. a criança escolhe o perfil em "Quem vai usar?" e digita o PIN;
     5. `sign_in_child(child, pin)` vincula a sessão ao perfil em `child_sessions`.
   - A lista de perfis fica no aparelho porque a sessão anônima não lê a lista de crianças. Uma criança cadastrada depois só aparece quando o responsável entrar de novo no aparelho.
   - Na web (S3-08), o fluxo é o mesmo, com a sessão em cookie ([Spike B](./spikes/b-sessao-no-next.md)). A sessão anônima não entra na área dos pais: o proxy e a página conferem.
2. **Papel pelos dados.**
   - O Supabase emite o mesmo papel do Postgres (`authenticated`) para o responsável e para a sessão anônima. Por isso, quem separa os papéis são os dados:
     - `is_guardian()`: existe uma linha em `guardians` para `auth.uid()`;
     - `current_child_id()`: existe uma linha válida em `child_sessions` (`expires_at > now()`);
     - `current_family_id()`: a família de um ou de outro.
   - **Uma sessão tem um papel só.**
     - `sign_in_child` recusa a sessão de responsável e a que não é anônima (`sessao_nao_anonima`).
     - `create_family` e `accept_invite` recusam a sessão anônima e a que tem vínculo de criança. A recusa é explícita (`is_anonymous` e `current_child_id()`). Hoje ela acontece por acaso, porque `guardians.email` é `not null`.
   - Uma sessão anônima sem vínculo válido não lê nada, nem o hash do PIN.
3. **Toda política declara o papel.** Nenhuma política compara só a família.
   - **Achado do Spike A:** quando `current_family_id()` passa a valer também para a criança, toda política que só compara a família passa a valer para ela. No esquema atual, a criança leria tudo da família, inclusive o nome e o e-mail dos responsáveis.
   - O responsável usa `family_id = current_family_id() and is_guardian()`.
   - A criança usa `child_id = current_child_id()` (em `children`, o `id`), só para `select`. A escrita da criança é só pelas RPCs dela.
   - Nas políticas, as funções são chamadas como `(select public.is_guardian())`. Assim o Postgres avalia a função uma vez por consulta, e não uma vez por linha (recomendação do Supabase).
   - As views que somam dados da criança (`child_balances` e `child_skill_xp`, do S1-01) são criadas com `security_invoker = true`. Sem isso, uma view do Postgres lê as tabelas com o dono dela e ignora a RLS.
   - Toda tabela nova nasce com as duas políticas e com o teste "a criança não lê X" (S2-01).
4. **O que cada papel lê e escreve.** "RPC" quer dizer que a escrita passa só pelas funções do [catálogo do ADR-004](./0004-consistencia.md#catálogo-das-rpcs). Só a agenda escolar aceita `delete` do cliente. A tarefa e a experiência são arquivadas, e o resto nunca se apaga (a exclusão de dados do S3-03 é uma RPC própria).

   | Tabela | Responsável | Criança |
   | --- | --- | --- |
   | `families` | Lê e edita a própria | Lê a própria (o fuso decide o "hoje") |
   | `guardians` | Lê os da família e edita o próprio perfil | Nada |
   | `guardian_invites` | Lê; cria e revoga por RPC | Nada |
   | `children` | Lê, cria e edita as da família; o PIN só por RPC | Lê só o próprio perfil |
   | `child_pins` e `child_sessions` | Nada (só as RPCs) | Nada (só as RPCs) |
   | `tasks` | Lê e cria; edita e arquiva por RPC (versão e corte) | Lê as próprias |
   | ocorrências, exceções e `day_orders` | Lê; escreve por RPC | Lê as próprias; escreve pelas RPCs da criança |
   | `piece_ledger` | Lê; escreve só por RPC | Lê os próprios lançamentos (a tela mostra só o saldo) |
   | `achievements` | Lê | Lê as próprias; marca como vista por RPC |
   | `rewards` | Lê e cria; edita e arquiva | Lê as ativas da família |
   | `redemptions` | Lê; decide e realiza por RPC | Lê os próprios; pede e cancela por RPC |
   | `school_events` | Lê, cria, edita e apaga | Lê a própria agenda |
   | `alerts` | Lê e marca como lido | Nada (a RPC da criança cria o alerta) |
   | `activity_log` | Lê | Nada |

5. **PIN ✅.**
   - São 4 dígitos (`^[0-9]{4}$`), guardados só como hash bcrypt (`crypt` com `gen_salt('bf')`) em `child_pins`. A tabela não tem política, e ninguém lê o hash.
   - **O responsável troca o PIN, mas não consegue vê-lo** (`set_child_pin`, só para responsável). Trocar o PIN zera o contador e o bloqueio. O texto do Figma muda de "ele vê e troca o PIN" para "ele troca o PIN".
   - **As tentativas contam por criança, no banco**, com `select … for update` na linha do PIN. Abrir outra sessão anônima não zera o contador, e duas tentativas simultâneas não leem o mesmo valor.
   - **5 erros seguidos bloqueiam por 15 minutos.** Durante o bloqueio, nem o PIN certo entra. O PIN certo zera o contador.
   - **`sign_in_child` devolve um resultado, em vez de lançar erro, no PIN errado:** `{ ok, motivo, tentativas_restantes, bloqueado_ate }`, com os motivos `pin_incorreto` e `bloqueado`. Um `raise` desfaria o incremento do contador junto com a transação.
     - Criança inexistente e PIN não cadastrado também respondem `pin_incorreto`, para não revelar o que existe.
     - O uso indevido continua lançando `P0001` com código: `sem_sessao` e `sessao_nao_anonima`.
   - `verify_child_pin` sai, porque confere o PIN sem limite de tentativas.
   - **Mensagens (S2-03):**
     - PIN errado e bloqueio: "Vamos tentar de novo daqui a pouco";
     - PIN esquecido: "Esqueceu? Chame um responsável: ele troca o PIN na área da família".

     A tela de bloqueio não mostra contagem regressiva.
6. **Validade, troca de perfil e saída.**
   - **O vínculo vale 12 horas** (`child_sessions.expires_at`). É a única validade da sessão da criança:
     - no plano Free, o refresh token do Auth não expira, porque o limite de tempo e de inatividade da sessão é recurso dos planos pagos;
     - renovar o token mantém o vínculo, porque o `auth.uid()` não muda.
   - **Vínculo vencido:** o token continua válido, mas a sessão volta a não ler nada. O app guarda o `expira_em` devolvido pelo `sign_in_child` e, depois dele, volta a "Quem vai usar?". O PIN vincula de novo a mesma sessão anônima, sem criar outro usuário.
   - **Trocar de perfil:** a criança segura o avatar e volta a "Quem vai usar?". Entrar com outro perfil pede o PIN dele e troca o vínculo da mesma sessão.
   - **Voltar à área dos pais pede e-mail e senha** (no Figma, "Responsáveis · com senha"). O app chama `sign_out_child()` e `signOut()` e abre o login do responsável.
7. **Usuários anônimos e limites.**
   - Cada "Entregar para a criança" cria um usuário anônimo em `auth.users`, e o Supabase não apaga os anônimos sozinho. No Spike A, o banco local tinha 43 depois dos testes.
   - **Limpeza:** uma função `security definer`, agendada uma vez por dia no Supabase Cron (`pg_cron`), apaga os usuários anônimos sem vínculo válido criados há mais de 7 dias. O `on delete cascade` leva junto a linha de `child_sessions`. É manutenção, não regra de produto. As regras continuam sem job agendado ([ADR-001](./0001-regras-de-tarefas.md)).
   - **Taxa:** no projeto hospedado, o padrão é de 30 logins anônimos por hora por IP, ajustável em *Authentication → Rate Limits*. Para um aparelho por família e algumas trocas por dia, sobra. O risco são várias famílias atrás do mesmo IP (a rede de uma escola ou o NAT da operadora). A resposta, nessa ordem:
     1. subir o limite;
     2. ligar o CAPTCHA (Turnstile), que fica fora do MVP;
     3. o plano B.
   - O usuário anônimo não tem e-mail, nome nem telefone. Os dados da criança ficam só em `children`.
8. **RPCs e permissão de execução.**
   - Toda RPC é `security definer`, com `set search_path = public` (mais `extensions`, quando usa `crypt`).
   - Toda RPC confere o papel na primeira linha: `so_responsavel` ou `so_crianca`.
   - **`security definer` ignora a RLS.** Por isso, cada RPC filtra pela família ou pela criança da sessão na própria consulta. Um id de outra família responde `fora_da_familia`.
   - Em cada RPC, `revoke execute … from public, anon` e `grant execute … to authenticated`. O Postgres dá `execute` a `public` por padrão, então sem o `revoke` a chave `anon` chamaria a função.
   - A lista de quem chama cada RPC está no [catálogo do ADR-004](./0004-consistencia.md#catálogo-das-rpcs).
9. **Realtime.**
   - `postgres_changes` respeita a RLS, com as mesmas funções de papel. A responsável recebe os eventos da família, a criança só os dela e outra família nada (Spike A).
   - O canal público `familia:<id>` (broadcast) sai (S1-03 e S2-02).
   - Ao assinar um canal, o cliente espera o estado `SUBSCRIBED` e recarrega os dados. No Spike A, o primeiro canal depois de subir o Supabase perdeu os eventos dos primeiros segundos.
10. **Cadastro e convites.**
    - **Confirmação de e-mail desligada no projeto de demonstração**, como o [PLANO](../planejamento/PLANO.md#custos-e-planos-gratuitos) já previa por causa do limite de e-mails do SMTP padrão. Com ela desligada, o `signUp` devolve a sessão, e o `create_family` roda logo depois (Spike B). Se a confirmação for ligada um dia, a família passa a nascer na rota de confirmação (`exchangeCodeForSession`), com nome e família guardados em `options.data` no `signUp`.
    - **Convite** (S1-01 e S2-08):
      - código único de 8 caracteres, válido por 48 horas, ligado ao e-mail do convidado;
      - `accept_invite(code, name)` confere o e-mail da conta;
      - vencido, usado, revogado ou aberto com outro e-mail, o convite devolve `convite_invalido`, com o motivo para a mensagem da tela;
      - qualquer responsável da família cria e revoga convites.
    - **Todos os responsáveis têm as mesmas permissões.** Não há administrador da família.
11. **Plano B ✅: Edge Function que cria um usuário por criança. Não foi necessário.** Ele passa a valer se:
    - o login anônimo for desligado ou limitado no projeto;
    - o limite por IP atingir famílias atrás do mesmo IP e subir o limite não bastar;
    - a criança precisar entrar num aparelho em que o responsável nunca entrou.

    Se for usado, este ADR registra o motivo.

### Fluxo de acesso

```mermaid
sequenceDiagram
  autonumber
  actor R as Responsável
  actor C as Criança
  participant App
  participant Auth as Supabase Auth
  participant DB as Postgres (RPC e RLS)
  R->>App: Entrar com e-mail e senha
  App->>Auth: signInWithPassword
  Auth-->>App: sessão do responsável
  App->>DB: lê as crianças da família (política do responsável)
  App->>App: guarda id, nome e cor do robô no aparelho
  R->>App: Entregar para a criança
  App->>Auth: signOut (o token do responsável sai do aparelho)
  App->>Auth: signInAnonymously
  Auth-->>App: sessão anônima (is_anonymous)
  C->>App: Quem vai usar? Lia e o PIN
  App->>DB: sign_in_child(Lia, PIN)
  alt PIN certo
    DB->>DB: zera o contador e grava child_sessions (12 h)
    DB-->>App: ok, child_id, expira_em
    App->>DB: Meu dia (política da criança: só os dados da Lia)
  else PIN errado
    DB->>DB: conta o erro (for update na linha do PIN)
    DB-->>App: pin_incorreto, tentativas_restantes
  else quinto erro, ou já bloqueado
    DB-->>App: bloqueado, bloqueado_ate (15 min)
  end
  C->>App: tentar aprovar (chamada direta à RPC)
  App->>DB: approve_completion(...)
  DB-->>App: so_responsavel
```

### Contrato proposto para o S1-03 (só tipos)

Os nomes são sugestão e se ajustam na revisão com o Dev 2.

```ts
// errors/index.ts: códigos novos deste ADR
//   "pin_bloqueado"   → sign_in_child devolveu motivo "bloqueado"
//   "convite_invalido" → com o motivo: "vencido" | "usado" | "revogado" | "outro_email"
//   "sem_permissao"    → a RPC respondeu so_responsavel, so_crianca, sem_sessao ou sessao_nao_anonima

// ports/index.ts
export type ChildSignIn =
  | { ok: true; childId: ChildId; expiresAt: Date }
  | { ok: false; reason: "pin_incorreto"; attemptsLeft: number }
  | { ok: false; reason: "bloqueado"; lockedUntil: Date };

/** Sessão da criança. No Supabase: signInAnonymously + RPCs. Em memória: um mapa de sessões. */
export interface ChildSessionGateway {
  /** Abre a sessão anônima, se ainda não houver, e vincula ao perfil. */
  signIn(input: { childId: ChildId; pin: string }): Promise<ChildSignIn>;
  signOut(): Promise<void>;
}

export interface ChildPinRepository {
  /** Só responsável. Troca o PIN e zera o bloqueio. Nunca devolve o PIN. */
  setPin(input: { childId: ChildId; pin: string }): Promise<void>;
}
```

## Alternativas consideradas

| Alternativa | Por que não |
| --- | --- |
| A criança na sessão do responsável (como hoje) | A separação ficaria só na interface, e o briefing exige no backend (p. 26). A criança poderia aprovar a própria tarefa e mudar o saldo |
| Usuário por criança criado por Edge Function (plano B) | Precisa da chave secreta numa função, de uma senha gerada guardada no aparelho e de um e-mail fictício por criança. É mais uma peça para operar e testar. Fica como plano B |
| E-mail e senha para a criança | A criança não tem e-mail (minimização, p. 26), e uma senha é difícil para uma criança pequena |
| Token próprio, assinado por uma Edge Function, com `child_id` no claim | Assinar tokens fora do Auth deixa renovação, revogação e Realtime por nossa conta |
| Um papel do Postgres só para a criança | O Supabase Auth só emite `anon` e `authenticated`. Um papel novo exigiria um token próprio |
| O claim `is_anonymous` como papel da criança | Qualquer pessoa cria uma sessão anônima. O claim diz que a sessão não é de responsável, mas não diz de qual criança ela é. O vínculo em `child_sessions` diz |
| Contar as tentativas na sessão ou no aparelho | Abrir outra sessão anônima ou reinstalar o app zeraria o contador |
| Lançar erro no PIN errado | O `raise` desfaz o incremento do contador junto com a transação |
| PIN de 6 dígitos ou senha | O Figma tem o teclado de 4 dígitos, que cabe na idade. Com 5 tentativas a cada 15 minutos, adivinhar um PIN leva, em média, mais de 10 dias seguidos tentando, e o bloqueio aparece para a família |
| Validade pela sessão do Auth (limite de tempo e de inatividade) | É recurso dos planos pagos. No Free, o refresh token não expira |
| Sessão da criança sem validade | Um aparelho esquecido ficaria com o perfil aberto para sempre. Com 12 horas, a criança digita o PIN uma vez por turno |
| Políticas só por família (como hoje), com a separação nas RPCs | A leitura continuaria aberta: a criança leria irmãos, e-mails dos responsáveis e o log da família |

## Consequências

**Positivas**

- A separação de papéis fica no banco, como o briefing pede. Ela vale para a web, para o app e para quem chamar a API direto.
- O token do responsável não fica no aparelho da criança.
- O PIN tem limite de tentativas no banco, e ninguém lê o hash, nem o responsável.
- O Realtime herda as mesmas regras, sem um canal por papel.
- Não há Edge Function nem segredo fora do Supabase. O custo continua zero.

**Negativas e trade-offs**

- Cada "Entregar para a criança" cria um usuário anônimo, e por isso entra a limpeza diária com `pg_cron`.
- A lista de perfis do aparelho pode ficar desatualizada até o responsável entrar de novo.
- O limite por IP pode atingir famílias atrás do mesmo IP. A resposta é subir o limite no painel.
- Quem souber o id de uma criança pode bloquear o PIN dela por 15 minutos. Os ids são UUIDs e só ficam no aparelho da família.
- Toda tabela precisa de duas políticas e de um teste de leitura por papel, e uma política esquecida abre os dados da família. A revisão do S3-03 confere a lista inteira.
- O PIN esquecido só volta pelo responsável, e nunca por e-mail.
- A criança digita o PIN uma vez a cada 12 horas.

**Pendências**

- S1-02: funções de papel, políticas por papel, PIN, `create_family` e `accept_invite` com a checagem explícita, limpeza dos anônimos e `revoke` em todas as RPCs.
- S2-01: os [testes de acesso](#testes-de-integração-s2-01) abaixo.
- S2-03 e S3-08: o fluxo no app e na web.
- S3-03: a revisão de todas as políticas e RPCs com o checklist, e o texto de `docs/seguranca-e-privacidade.md`.
- Projeto hospedado: conferir o login anônimo ligado, a confirmação de e-mail desligada e o limite em *Rate Limits*.
- Figma: "ele troca o PIN" no lugar de "ele vê e troca o PIN" ([ajustes do Sprint 0](../planejamento/sprint-0-fundacao/README.md#ajustes-no-figma)).

### Testes de integração (S2-01)

Cada regra deste ADR tem um teste contra o Supabase local, com clientes separados: responsável da família A, responsável da família B, Lia e Theo (crianças de A) e uma sessão anônima sem vínculo.

| # | Teste | Regra |
| --- | --- | --- |
| P01 | A sessão anônima sem vínculo não lê nenhuma tabela, nem `child_pins` | 2 |
| P02 | Lia lê o próprio perfil, as próprias tarefas, ocorrências, exceções, lançamentos, conquistas, pedidos e a própria agenda, e não lê nada do Theo | 3 e 4 |
| P03 | Lia não lê `guardians`, `guardian_invites`, `alerts` nem `activity_log` | 3 e 4 |
| P04 | Lia não grava direto em nenhuma tabela: `insert` é recusado, e `update` e `delete` atingem 0 linhas | 3 e 4 |
| P05 | Lia chama cada RPC de responsável e recebe `so_responsavel`; o responsável chama cada RPC da criança e recebe `so_crianca` | 8 |
| P06 | A chave `anon`, sem sessão, não executa nenhuma RPC | 8 |
| P07 | O responsável B não lê nem altera nada da família A: as tabelas e as views não devolvem nenhuma linha, e as RPCs devolvem `fora_da_familia` | 3 e 8 |
| P08 | `child_balances` e `child_skill_xp` mostram a Lia só a linha dela e não mostram nada ao responsável B | 3 |
| P09 | 5 PINs errados bloqueiam por 15 minutos, e o certo não entra no bloqueio; o PIN certo zera o contador; outra sessão anônima não zera; 5 tentativas em paralelo contam 5 | 5 |
| P10 | `sign_in_child` com a sessão de um responsável devolve `sessao_nao_anonima`; `create_family` e `accept_invite` com a sessão da Lia são recusados | 2 |
| P11 | Com `expires_at` no passado, a sessão da Lia volta a não ler nada; renovar o token mantém o vínculo | 6 |
| P12 | Só o responsável da família troca o PIN, e a troca zera o bloqueio | 5 |
| P13 | No Realtime, a Lia recebe só os eventos dela, e o responsável B não recebe nada da família A | 9 |
| P14 | O convite vencido, usado, revogado ou aberto com outro e-mail devolve `convite_invalido` com o motivo | 10 |
| P15 | A limpeza apaga o anônimo sem vínculo criado há mais de 7 dias e mantém o que tem vínculo válido | 7 |

### Impacto nas próximas tasks

| Task | O que muda |
| --- | --- |
| [S1-01](../planejamento/sprint-1-nucleo/01-migracao-v2.md) | `child_sessions (auth_uid, child_id, family_id, created_at, expires_at)`, com `auth_uid` referenciando `auth.users` com `on delete cascade`. `failed_attempts` e `locked_until` em `child_pins`. Views com `security_invoker = true` |
| [S1-02](../planejamento/sprint-1-nucleo/02-rls-acesso-e-rpcs.md) | As funções e o padrão das políticas da migração do Spike A, em todas as tabelas. `sign_in_child` como no spike. `create_family` e `accept_invite` com a checagem explícita. `verify_child_pin` sai. `revoke` e `grant` em todas as RPCs. Limpeza dos anônimos com `pg_cron`. As RPCs da criança recebem a data no fuso da família ([ADR-004](./0004-consistencia.md)), e não `current_date` como no spike |
| [S1-03](../planejamento/sprint-1-nucleo/03-adaptador-supabase-v2.md) | Portas `ChildSessionGateway` e `ChildPinRepository`; os códigos `pin_bloqueado`, `convite_invalido` e `sem_permissao`; o canal público sai |
| [S1-07](../planejamento/sprint-1-nucleo/07-web-sessao.md) | Área dos pais só com sessão de responsável, conferida no proxy e na página ([Spike B](./spikes/b-sessao-no-next.md)). Cadastro com `signUp` e `create_family` na mesma ação, com a confirmação de e-mail desligada |
| [S2-01](../planejamento/sprint-2-rotina-e-confirmacao/01-testes-de-integracao.md) | Os testes P01 a P15 |
| [S2-02](../planejamento/sprint-2-rotina-e-confirmacao/02-alertas-e-tempo-real.md) | Esperar `SUBSCRIBED` e recarregar ao assinar |
| [S2-03](../planejamento/sprint-2-rotina-e-confirmacao/03-app-acesso-e-perfis.md) | Um cliente Supabase só no app, com a sessão persistida (`expo-sqlite/localStorage`) e injetado no container. `childId` e `familyId` vêm da sessão, nunca de `DEMO_*`. Lista de perfis guardada no login do responsável. Vínculo vencido volta a "Quem vai usar?". Mensagens com `motivo`, `tentativas_restantes` e `bloqueado_ate`. Não chamar o Supabase com `await` dentro do `onAuthStateChange` |
| [S2-08](../planejamento/sprint-2-rotina-e-confirmacao/08-web-familia-e-agenda.md) | Mensagens do convite pelo motivo do `convite_invalido`. "Trocar PIN", sem mostrar o PIN atual |
| [S3-03](../planejamento/sprint-3-gamificacao-e-preferencias/03-seguranca-e-lgpd.md) | O checklist confere as duas políticas por tabela, o `security_invoker` das views e o `revoke` das RPCs |
| [S3-08](../planejamento/sprint-3-gamificacao-e-preferencias/08-web-area-da-crianca.md) | O mesmo fluxo na web, com a sessão anônima em cookie |

## Pontos para a revisão

**Dev 2 (portas do domínio)**

- A porta `ChildSessionGateway`, separada dos repositórios, e o resultado do PIN como valor (`ChildSignIn`), e não como erro.
- O código `sem_permissao` para quando a criança chama uma RPC de responsável. A tela nunca deveria chegar a ele, mas o adaptador precisa mapear.
- `fora_da_familia` também no banco, para os dois adaptadores devolverem o mesmo código.

**Dev 3 (fluxo no app)**

- Validade de 12 horas: a criança digita o PIN uma vez por turno (manhã e noite).
- A lista de perfis guardada no aparelho, com nome e cor do robô.
- Trocar de perfil segurando o avatar, com o PIN do outro perfil.
- Os textos de PIN errado, bloqueio e PIN esquecido, sem contagem regressiva.

## Referências

- Briefing: p. 6 (cobertura do mobile: acesso inicial pelo responsável e acesso da criança), p. 11 (vários responsáveis e convite), p. 26 (autenticação, permissões no backend, isolamento, histórico e minimização) e p. 33 e 34 (cenários de aceite).
- Figma: [Entrar (App)](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=106-1400), [Quem vai usar? (App)](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=106-1736), [PIN da criança (App)](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=106-1855) e [Formulários e feedback](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System?node-id=76-129) (PIN com teclado numérico).
- Spikes: [A · Sessão da criança](./spikes/a-sessao-da-crianca.md) e [B · Sessão no Next 16](./spikes/b-sessao-no-next.md).
- Código: `supabase/migrations/20261128000000_init.sql` (políticas, `set_child_pin` e `verify_child_pin`), `apps/mobile/src/infra/container.ts` e `apps/web/src/infra/container.ts`.
- Plano: [Decisões](../planejamento/PLANO.md#decisões-adr-resumido), [Ponto de partida](../planejamento/PLANO.md#ponto-de-partida-auditoria-do-código-2811) e [Custos e planos gratuitos](../planejamento/PLANO.md#custos-e-planos-gratuitos).
