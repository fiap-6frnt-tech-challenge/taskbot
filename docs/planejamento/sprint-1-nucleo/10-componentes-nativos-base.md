# S1-10 — Componentes nativos base, formulários e feedback, fontes no app

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/ui-native-base` |
| **Depende de** | S0-06 (Spike C) |
| **Desbloqueia** | S2-03, S2-09, S2-10, S3-10 |

## Contexto

O app usa os componentes do template do Expo (`ThemedText`, `ThemedView`) e as fontes do sistema. O briefing pede coerência visual e cognitiva com a web (p. 5 do briefing original).

## Implementação

1. Pacote `packages/ui-native` (`@taskbot/ui-native`) com os mesmos nomes e props da web:
   - Botão, Selo de status, Etiqueta de habilidade, Carimbo, Barra de etapas, Alternador segmentado e Cartão;
   - da página "Formulários e feedback" do Figma: campo de PIN com teclado numérico (teclas de 72 px, sem tempo limite), diálogo, aviso (acima das abas), estado da tela e carregando.
2. Provedor de preferências: modo, tema, contraste, fonte de leitura, nível de fonte e baixo estímulo (lidos do perfil da criança); hook `useTokens()` que devolve as cores resolvidas (`resolveColors`).
3. Fontes com `expo-font` (Baloo 2, Nunito, Space Grotesk, Outfit, Inter, Atkinson Hyperlegible, OpenDyslexic) e texto que soma o nível da preferência à escala do sistema.
4. Acessibilidade nativa: `accessibilityRole`, `accessibilityState`, `accessibilityLabel` e `hitSlop` até 48 px.
5. Limpar o template do Expo (logos, tutorial, ícones de exemplo) e usar o logo do TaskBot no ícone e na splash do app (página "Marca e mascote" do Figma).

## Validação

- [ ] TalkBack lê nome, papel e estado de cada componente
- [ ] Com a fonte do sistema no máximo e o nível A+++, nada é cortado
- [ ] Histórias dos nativos no Storybook (caminho do Spike C) ou capturas no MDX (plano B)
