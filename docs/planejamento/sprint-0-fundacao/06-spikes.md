# S0-06 — Spikes de risco (um por dev)

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Todos (A: Dev 1 · B: Dev 2 · C: Dev 3) |
| **Duração** | 0.5 dia cada |
| **Prioridade** | P0 |
| **Branch** | `spike/<nome>` (descartável, não entra na `main`) |
| **Depende de** | S0-02 (A e B) |
| **Desbloqueia** | S0-05, S1-02, S1-07, S1-10, S2-03, S3-11 |

## Spike A — Sessão da criança (Dev 1)

**Objetivo:** validar na prática a decisão aceita em 28/11 (login anônimo + vínculo por PIN) com RLS, Realtime e o cliente Supabase no Expo.

1. Ligar o login anônimo no Supabase local; criar `child_sessions` e `sign_in_child` de teste.
2. No app, encerrar a sessão do responsável, entrar anônimo, vincular e ler só as tarefas da criança.
3. Conferir que essa sessão não consegue aprovar nem ler outra criança.

**Saída:** limites encontrados (taxa de login anônimo, validade da sessão) e o padrão para o S1-02. Se houver bloqueio, prova mínima do plano B (Edge Function), registrada no ADR-003.

**Registro:** [Spike A — Sessão da criança](../../adr/spikes/a-sessao-da-crianca.md)

## Spike B — Sessão no Next 16 (Dev 2)

**Pergunta:** `@supabase/ssr` com cookies no `proxy.ts` do Next 16, Server Components e Server Actions chamando casos de uso com um container por requisição?

1. Login, leitura de uma página protegida e uma Server Action que grava.
2. Medir se o modo demonstração (em memória) continua funcionando sem variáveis.

**Saída:** padrão de container por requisição para o S1-07.

**Registro:** [Spike B — Sessão no Next 16](../../adr/spikes/b-sessao-no-next.md)

## Spike C — Nativos no Storybook e fontes no app (Dev 3)

**Perguntas:** um componente React Native renderiza no Storybook via `@storybook/react-native-web-vite`? Fontes custom e escala A–A+++ somadas ao `fontScale` do sistema funcionam no Expo SDK 58? As abas nativas (`NativeTabs`) reproduzem a barra de abas do Figma?

1. Um botão nativo com uma história, no mesmo Storybook (ou composto por `refs`).
2. `expo-font` com Baloo 2, Nunito e OpenDyslexic, `allowFontScaling` e multiplicador da preferência.
3. Barra de abas do Figma (item ativo em pílula, ícones Duotone e cores do modo) com `NativeTabs`. Se não der, abas JS do Expo Router com barra própria.

**Saída:** caminho escolhido para documentar os nativos (ou plano B com capturas no MDX), o padrão de texto escalável para o S1-10 e o tipo de abas para o S2-03.

**Registro:** [Spike C — Nativos no Storybook, fontes e abas](../../adr/spikes/c-nativos-e-fontes.md)

## Validação

- [ ] Cada spike registrado em 1 página (`docs/adr/` ou comentário no ADR relacionado), com decisão e plano B
- [ ] Nenhum código de spike mergeado na `main`
