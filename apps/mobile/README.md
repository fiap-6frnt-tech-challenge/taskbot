# @taskbot/mobile

App mobile do TaskBot em React Native com Expo (Expo Router).

```bash
pnpm --filter @taskbot/mobile start   # abre o Expo; use o app Expo Go ou um emulador
```

- `src/app`: rotas (abas Meu dia e Painel).
- `src/modules`: uma pasta por funcionalidade (`meu-dia`, `tarefa`, `escolhas`, `oficina`, `loja`, `painel`, `fila`...), usando os mesmos casos de uso de `@taskbot/domain` que a web. Rotas e outros módulos importam só o `index.ts` de cada uma.
- `src/shared`: componentes, hooks e tema comuns; `src/shared/constants/theme.ts` traz as cores de `@taskbot/design-tokens`.
- `src/infra/container.ts`: escolhe o adaptador (Supabase ou demonstração em memória).

Para instalar bibliotecas nativas, use `pnpm exec expo install <pacote>` dentro desta pasta.
