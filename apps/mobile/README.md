# @taskbot/mobile

App mobile do TaskBot em React Native com Expo (Expo Router).

```bash
pnpm --filter @taskbot/mobile start   # abre o Expo; use o app Expo Go ou um emulador
```

Sem `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` (veja o `.env.example` da raiz), o app roda em modo demonstração: qualquer e-mail e senha entram como Ana, e o PIN da Lia e do Theo é `1234`.

- `src/app`: rotas em três grupos, com a guarda por papel em `_layout.tsx` (ADR-003):
  - `(acesso)`: Entrar, Quem vai usar? e PIN da criança;
  - `(crianca)`: abas da criança (Meu dia);
  - `(pais)`: abas do responsável (Painel).
- `src/modules`: uma pasta por funcionalidade (`acesso`, `meu-dia`, `tarefa`, `escolhas`, `oficina`, `loja`, `painel`, `fila`...), usando os mesmos casos de uso de `@taskbot/domain` que a web. Rotas e outros módulos importam só o `index.ts` de cada uma.
- `src/shared`: o que as telas dividem (barra de abas, tema da navegação, fontes do app em `fontes.ts`, medidas em `layout.ts`). Componentes, texto e cores vêm de `@taskbot/ui-native` (`Botao`, `Texto`, `useTokens()`...), descritos na seção 10 do [DESIGN.md](../../DESIGN.md).
- `src/infra/sessao.tsx`: quem está usando o aparelho (responsável, criança ou ninguém). Guarda no aparelho a lista de perfis e a criança da sessão até o vínculo vencer (12 horas).
- `src/infra/preferencias-da-crianca.tsx`: lê o perfil da criança e aplica modo, tema, contraste, fonte e baixo estímulo na área dela.
- `src/infra/container.ts`: escolhe o adaptador (Supabase, com a sessão guardada pelo `expo-sqlite`, ou demonstração em memória).
- `src/infra/consultas.ts`: cache das telas (TanStack Query), que busca de novo quando o app volta ao primeiro plano.

Para instalar bibliotecas nativas, use `pnpm exec expo install <pacote>` dentro desta pasta.
