# S3-11 — Storybook: componentes nativos e estados (P1)

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 0.5 dia |
| **Prioridade** | P1 |
| **Branch** | `dev3-app/storybook-nativo` |
| **Depende de** | S0-06 (Spike C), S2-09 |
| **Desbloqueia** | S4-07 |

## Contexto

A documentação do Design System fica no Storybook. Os componentes web já nascem com histórias; os nativos precisam aparecer ao lado deles para mostrar a coerência entre plataformas.

## Implementação

1. Seguir o caminho do Spike C: histórias dos componentes de `@taskbot/ui-native` via `@storybook/react-native-web-vite` (Storybook próprio composto por `refs` no principal) ou, no plano B, páginas MDX com capturas.
2. Página "Componentes · Web × Nativo" com o mesmo componente lado a lado.
3. Conferir que todas as histórias têm os estados (normal, foco, desabilitado, carregando, erro, sucesso, quando fizer sentido).

## Validação

- [ ] Storybook publicado com as duas plataformas (o `storybook.yml` publica no merge; o build local passa com as histórias web e nativas)
- [x] axe sem violações sérias nas histórias: 177 histórias em 4 variações (padrão, Ateliê, Laboratório, escuro com alto contraste), nenhuma violação séria ou crítica depois das duas correções abaixo

## Cuidados

- **Caminho do Spike C:** um Storybook só, com `@storybook/react-native-web-vite` e sem `refs`. Os nativos já tinham histórias (S1-10 e S2-09). Esta task acrescentou a página e os estados de foco.
- **Página "Componentes › Web × Nativo":** fica em `componentes/web-e-nativo.stories.tsx`, com 8 comparações. O `id` é fixo (`componentes-web-e-nativo`), porque o "×" do título entraria na URL como `%C3%97`.
- **Histórias "Foco":** o `play` aperta Tab (`userEvent.tab()`) e o anel aparece como na navegação pelo teclado. Elas existem nos controles da web (botão, campos, opção, caixa, seleção, deslizante, alternador, PIN e item de menu) e nos nativos (botão, campo, alternador e teclado numérico). Na página Docs o `play` não roda: o anel só aparece com a história aberta.
- **O `preview.css` ganhou o `:focus-visible` do `globals.css` da web.** Sem essa regra, os links da navegação mostravam o anel padrão do navegador, mas só no Storybook.
- **Correções que o axe pediu, as duas nos nativos:**
  - **Campo de PIN:** na web, o react-native-web descarta o `accessibilityValue`, e o `aria-label` numa `div` sem papel é proibido. Na web, o campo virou `role="img"` com "PIN: 2 de 4 números digitados". No Android nada muda.
  - **`LinhaDeAprovacao`:** no carregando, o rótulo para o leitor de tela dizia "Aprovar" enquanto o botão mostrava "Aprovando…". Agora o rótulo acompanha o texto visível. A fila do app (`apps/mobile/src/modules/fila/aprovacao.tsx`) tem o mesmo padrão e fica para a auditoria (S4-02).
- **Diferença que a página mostrou:** o erro do `CampoTexto` vem com ícone e texto na web, e só com texto em negrito no nativo. Fica para a auditoria (S4-02).
- **Estados sem história no nativo:** o `AlternadorSegmentado` e o `CampoTexto` nativos não têm desabilitado, porque o app não usa.
- O axe rodou fora do repositório (Playwright, `@axe-core/playwright` e o Chrome) sobre o build estático. As regras moderadas de página, como região e título, não contam numa história isolada.
- TalkBack e aparelho não foram testados: a mudança do PIN só vale para a web.

## Se for cortada

Os nativos ficam documentados no README do pacote, com capturas.
