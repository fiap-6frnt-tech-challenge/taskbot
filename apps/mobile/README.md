# @taskbot/mobile

App mobile do TaskBot em React Native com Expo (Expo Router).

```bash
pnpm --filter @taskbot/mobile start   # abre o Expo; use o app Expo Go ou um emulador
```

- `src/app`: rotas (abas Meu dia e Painel).
- `src/modules`: uma pasta por funcionalidade (`meu-dia`, `tarefa`, `escolhas`, `oficina`, `loja`, `painel`, `fila`...), usando os mesmos casos de uso de `@taskbot/domain` que a web. Rotas e outros módulos importam só o `index.ts` de cada uma.
- `src/shared`: o que as telas dividem (barra de abas, fontes do app em `fontes.ts`, medidas em `layout.ts`). Componentes, texto e cores vêm de `@taskbot/ui-native` (`Botao`, `Texto`, `useTokens()`...), descritos na seção 10 do [DESIGN.md](../../DESIGN.md).
- `src/infra/preferencias-da-crianca.tsx`: lê o perfil da criança e aplica modo, tema, contraste, fonte e baixo estímulo em todo o app.
- `src/infra/container.ts`: escolhe o adaptador (Supabase ou demonstração em memória).

Para instalar bibliotecas nativas, use `pnpm exec expo install <pacote>` dentro desta pasta.
