# @taskbot/mobile

App mobile do TaskBot em React Native com Expo (Expo Router).

```bash
pnpm --filter @taskbot/mobile start   # abre o Expo; use o app Expo Go ou um emulador
```

- `src/app`: rotas (abas Meu dia e Painel).
- `src/modules`: telas por módulo, usando os mesmos casos de uso de `@taskbot/domain` que a web.
- `src/constants/theme.ts`: cores vindas de `@taskbot/design-tokens`.
- `src/infra/container.ts`: escolhe o adaptador (Supabase ou demonstração em memória).

Para instalar bibliotecas nativas, use `pnpm exec expo install <pacote>` dentro desta pasta.
