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

## Cuidados

- Use sempre o `Texto` de `@taskbot/ui-native`, nunca o `Text` do React Native direto: é ele que aplica o nível de fonte da criança, a escala do sistema e o nome da fonte por peso.
- Peso novo de fonte: acrescente em `PESOS_DAS_FONTES` (`packages/ui-native/src/fontes.shared.ts`) e em `apps/mobile/src/shared/fontes.ts` no mesmo PR. Sem o arquivo carregado, o Android cai na fonte do sistema sem avisar.
- O export web do app (`expo export`) não carrega as famílias do `@fontsource` que o `fontes.web.ts` pede, então lá o texto sai na fonte do sistema. O alvo do app é Android e iOS; a web nativa com as fontes certas é o Storybook.
- A criança ainda é a da demonstração (`DEMO_CHILD_ID`) e o perfil vem de `getMyDay`. O S2-03 troca pela criança da sessão, sem mexer no `PreferenciasDaCrianca`.
- Os ícones das abas (`home.png` e `painel.png`) continuam até o S2-03 trazer as abas Meu dia, Oficina e Loja com os ícones Duotone.
- O `react-native-svg` importa `@react-native/assets-registry` no código web, e o React Native 0.88 não instala esse pacote: ele é `devDependency` do Storybook. Se outro app web usar componentes nativos, precisa do mesmo.
