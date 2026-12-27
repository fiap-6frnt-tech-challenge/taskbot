# Arquitetura

O TaskBot é um monorepo com duas aplicações, web e app, sobre o mesmo domínio e o mesmo banco. As regras ficam em dois lugares que se conferem: no domínio, em TypeScript puro, e no Postgres, em funções atômicas.

## Componentes

```mermaid
flowchart TB
  subgraph Apps
    WEB["apps/web<br/>Next.js: responsáveis e área mínima da criança"]
    APP["apps/mobile<br/>Expo: criança, e painel, fila e alertas do responsável"]
    SB["apps/storybook<br/>documentação do Design System"]
  end
  subgraph Pacotes
    UI["packages/ui<br/>componentes web"]
    UIN["packages/ui-native<br/>componentes nativos"]
    TK["packages/design-tokens"]
    DOM["packages/domain<br/>entidades, portas e casos de uso"]
    ADP["packages/supabase-adapter<br/>implementa as portas"]
  end
  subgraph Supabase
    AUTH["Auth"]
    PG["Postgres<br/>RLS e RPCs"]
    RT["Realtime"]
  end
  WEB --> UI & DOM & ADP
  APP --> UIN & DOM & ADP
  SB --> UI & UIN
  UI --> TK
  UIN --> UI & TK
  ADP --> DOM
  ADP --> AUTH & PG & RT
```

| Parte | Tecnologia | Papel |
| --- | --- | --- |
| Web | Next.js 16 (App Router), React 19 | Páginas no servidor e Server Actions. O `proxy.ts` renova a sessão e barra a área dos pais |
| App | React Native com Expo e TanStack Query | Telas da criança e o essencial do responsável. Android é a plataforma entregue |
| Domínio | TypeScript sem framework | Regras, com o relógio injetado (`Clock`) para testar datas |
| Banco | Supabase: Postgres, Auth e Realtime | Persistência, permissões e avisos em tempo real |

## Camadas e dependências

```
telas e rotas → casos de uso (@taskbot/domain) → portas (interfaces) → adaptador
                                                                        ├─ Supabase
                                                                        └─ memória (testes e demonstração)
```

- **Portas e adaptadores.** O domínio declara o que precisa em [`ports`](../packages/domain/src/ports/index.ts). Há dois adaptadores: o do Supabase e o em memória.
- **Um só lugar escolhe o adaptador:** [`container.ts` da web](../apps/web/src/infra/container.ts) e [`container.ts` do app](../apps/mobile/src/infra/container.ts). Sem as variáveis do Supabase, entra o modo demonstração.
- **Módulos por funcionalidade.** Cada pasta de `src/modules` expõe só o próprio `index.ts`. O que é comum fica em `src/shared`.

A CI confere estas regras com o dependency-cruiser (`pnpm deps:check`):

| Regra | O que impede |
| --- | --- |
| `dominio-puro` | O domínio importar apps, UI, React, Next, Expo ou Supabase |
| `ui-sem-app-nem-adaptador` | Componente conhecer um app ou o banco |
| `adaptador-so-na-infra` | Tela falar direto com o Supabase |
| `modulo-so-pelo-index` e `rota-so-pelo-index` | Usar o interior de um módulo |
| `shared-sem-modulo` | O código comum depender de um módulo |
| `sem-ciclo` | Dependência circular |

O diagrama completo, gerado dos imports, está em [dependências entre pacotes e módulos](./dependencias.md).

## Persistência

Todas as tabelas do schema `public` têm RLS e pertencem a uma família.

| Grupo | Tabelas |
| --- | --- |
| Família e acesso | `families`, `guardians`, `guardian_invites`, `children`, `child_pins`, `child_sessions` |
| Rotina | `tasks`, `task_completions` (ocorrências), `occurrence_exceptions`, `day_orders`, `school_events` |
| Gamificação | `piece_ledger` (extrato), `achievements`, `rewards`, `redemptions` |
| Acompanhamento | `alerts`, `activity_log` |

Duas views calculam o saldo (`child_balances`) e os pontos (`child_skill_xp`). O saldo é a soma do extrato: não existe coluna de saldo para ficar errada.

**Escolhas que valem conhecer**

- **A ocorrência só é gravada na primeira ação.** O dia é calculado pela recorrência, então não há linhas para dias futuros ([regras de tarefas](./regras-de-tarefas.md#8-recorrência-e-ocorrências)).
- **O extrato e o histórico só crescem.** Um estorno é uma linha nova.
- **Editar cria uma versão da tarefa.** Os dias que passaram ficam como eram.

As migrações ficam em [`supabase/migrations`](../supabase/migrations). O número no nome é a identidade: duas com o mesmo número colidem.

## Permissões

O banco decide, e não a tela.

- **Responsável:** entra com e-mail e senha e alcança só a própria família.
- **Criança:** usa uma sessão anônima do Supabase, ligada ao perfil por PIN, por 12 horas. Lê só o que é dela e age só pelas RPCs dela.
- **RPCs:** toda mudança de estado passa por uma função `security definer`, que confere o papel na primeira linha.

Papéis, dados guardados e exclusão estão em [segurança e privacidade](./seguranca-e-privacidade.md). As funções estão na [referência das RPCs](./rpcs.md).

## Consistência

Dois responsáveis podem agir ao mesmo tempo, e um toque pode chegar duas vezes. Cada RPC é uma transação com três defesas:

1. **Guarda de estado:** a mudança só vale se o item ainda está no estado esperado. Quem chega depois recebe quem fez e quando.
2. **Chave única:** crédito, troca, conquista e bônus têm chave. Repetir não duplica.
3. **Fila por criança:** as operações que mexem no saldo da mesma criança esperam uma pela outra.

Na edição de tarefa, a coluna `version` detecta quem salvou primeiro. Os casos e os testes estão em [regras de tarefas, seção 16](./regras-de-tarefas.md#16-ações-repetidas-e-simultâneas).

## Comunicação em tempo real

```mermaid
sequenceDiagram
  participant A as App (Lia)
  participant P as Postgres
  participant R as Realtime
  participant W as Web (Ana)
  A->>P: submit_task
  P->>P: ocorrência e alerta na mesma transação
  P-->>A: Aguardando confirmação
  P->>R: mudança em alerts e task_completions
  R-->>W: evento, filtrado pela RLS
  W->>P: busca de novo
  W->>P: approve_completion
  R-->>A: evento, e o Meu dia atualiza
```

- São publicadas três tabelas: `alerts`, `task_completions` e `redemptions`.
- O evento só avisa que algo mudou. A tela busca o dado de novo: `router.refresh()` na web e invalidação do cache no app. Assim, o dado tem uma fonte só.
- Não há push nem e-mail. Detalhes em [alertas e resumo diário](./alertas.md).

## Decisões

| ADR | Decide |
| --- | --- |
| [001 · Regras de tarefas](./adr/0001-regras-de-tarefas.md) | Estados, recorrência, edição e exceções |
| [002 · Gamificação](./adr/0002-gamificacao.md) | Peças, evolução por autonomia, conquistas e trocas |
| [003 · Acesso da criança](./adr/0003-acesso-da-crianca.md) | Sessão anônima com PIN, papéis e RLS |
| [004 · Consistência](./adr/0004-consistencia.md) | RPCs atômicas, idempotência e conflitos |

Os testes que antecederam as decisões estão em [`docs/adr/spikes`](./adr/spikes).
