# Spike C — Nativos no Storybook, fontes e abas no app

| | |
| --- | --- |
| **Status** | concluído em 2026-12-05 |
| **Task** | [S0-06](../../planejamento/sprint-0-fundacao/06-spikes.md) |
| **Branch** | `spike/nativos-e-fontes` (descartável; código e capturas em `spike/evidencias/`) |
| **Versões** | Storybook 10.6.9 · Vite 8.4 · Expo SDK 58.1 · React Native 0.88.1 · react-native-web 0.21.4 · expo-router 58.0.33 · emulador Pixel 6a com Android 17 |
| **Desbloqueia** | [S1-10](../../planejamento/sprint-1-nucleo/10-componentes-nativos-base.md), [S2-03](../../planejamento/sprint-2-rotina-e-confirmacao/03-app-acesso-e-perfis.md), [S3-11](../../planejamento/sprint-3-gamificacao-e-preferencias/11-storybook-nativo.md) |

## Perguntas e respostas

| Pergunta | Resposta |
| --- | --- |
| Um componente React Native renderiza no Storybook via `@storybook/react-native-web-vite`? | **Sim, no mesmo Storybook.** Não precisa de `refs` nem de um segundo Storybook. |
| Fontes custom e escala A–A+++ somadas ao `fontScale` do sistema funcionam no Expo SDK 58? | **Sim**, com dois cuidados: um nome de fonte por peso no Android e a OpenDyslexic em OTF/TTF atual. |
| `NativeTabs` reproduz a barra de abas do Figma? | **Sim, no Android.** A pílula do item ativo é o indicador do Material 3, e os ícones Duotone saem com as cores originais. |

## O que foi feito

1. Um `@taskbot/ui-native` mínimo, com `Botao` (mesmos nomes e props do `Botao` da web), `Texto`, `ProvedorDePreferencias` e `useTokens()`.
2. O Storybook (`apps/storybook`) trocou `@storybook/react-vite` por `@storybook/react-native-web-vite` e ganhou a história "Nativos/Botão". O build e as histórias web existentes continuam iguais. As capturas foram feitas com o Edge headless.
3. No app, as fontes Baloo 2 e Nunito vieram de `@expo-google-fonts/*`, e a OpenDyslexic de um OTF local. A tela de teste tem os níveis A–A+++ e liga a fonte de dislexia e o modo Laboratório.
4. A barra de abas virou Meu dia, Oficina e Loja com `NativeTabs` e os ícones Duotone exportados do Figma.
5. Medição no emulador: fonte do sistema em 1× e em 2×, nível A e A+++, árvore de acessibilidade lida com o `uiautomator`.

## Resultado

**Storybook**

- O framework `react-native-web-vite` estende o `react-vite`. As histórias web (DOM + CSS Modules) e as nativas (react-native-web) convivem no mesmo build, e `typecheck`, `build` e `deps:check` passam.
- O Vite resolve as extensões `.web.ts` antes de `.ts`. Isso permite que o mesmo componente nativo tenha um arquivo só para a web, como foi preciso nas fontes (abaixo).

**Fontes**

- No Android, `fontWeight` não escolhe o arquivo de uma família carregada pelo `expo-font` em tempo de execução: Baloo 2 com `fontWeight: 800` sai na fonte regular. Cada peso precisa de um nome próprio (`Baloo2_800ExtraBold`, os nomes dos pacotes `@expo-google-fonts`), e o texto escolhe o nome pelo peso do token.
- Na web, esses nomes não existem. Um `fontes.web.ts` devolve a família com o peso (`"Baloo 2"`, `800`), servida pelo `@fontsource`.
- O `@fontsource/opendyslexic` só tem woff/woff2, que o Android não lê. O app precisa do arquivo OTF/TTF. O que foi testado (pacote npm `open-dyslexic` 1.0.3, de 2015) desenha o "í" com espaçamento errado ("ní vel"). Na implementação, usar a versão atual do site oficial (licença SIL OFL) e conferir os acentos do português.
- `useFonts` no `_layout` segura a splash até as fontes carregarem. Sem isso, o primeiro quadro sai na fonte do sistema.

**Escala**

- O tamanho final é token × nível (`fontScaleSteps`: 1; 1,125; 1,25; 1,4) × escala do sistema. Com `allowFontScaling` ligado e sem `maxFontSizeMultiplier`, o React Native aplica a escala do sistema ao `fontSize` e ao `lineHeight`.
- O Android 14+ escala de forma não linear: com o sistema em 2×, o corpo (16) dobra, mas o título (28) cresce cerca de 1,35×. Os títulos grandes não explodem.
- No pior caso (A+++ com o sistema em 2×, total 2,8×), o texto quebra linha e a tela rola. Nada foi cortado na horizontal.
- Trocar o tamanho de fonte do sistema recria a Activity e o app recarrega: o estado em memória se perde. As preferências precisam estar guardadas (perfil da criança ou armazenamento local), não só no estado do React.

**Abas**

- `NativeTabs` no Android aceita `indicatorColor` (a pílula), `labelStyle` com `fontFamily` (Nunito ExtraBold carregada pelo `expo-font`), cores por estado e ícones com `renderingMode="original"`.
- No Figma, a aba inativa mostra o ícone sobre o azulejo pastel e a ativa mostra só o desenho sobre a pílula. São duas imagens por aba, `src={{ default, selected }}`.
- Os componentes de ícone do Figma exportam com fundo branco (o quadro do símbolo tem preenchimento). É preciso exportar sem o preenchimento, ou com fundo transparente, nas duas variantes. No spike o fundo foi removido com um script.
- Os props mudam em tempo real, então trocar de modo (Ateliê ↔ Laboratório) troca cores, ícones e fonte da barra sem remontar a navegação.
- Acessibilidade: cada aba aparece para o TalkBack com o rótulo e o estado selecionado. O `Botao` nativo aparece como `Button` com o nome vindo do texto, e o Mini tem 38 dp com `hitSlop` até 48 dp.

## Decisão

1. **Um Storybook só**, com o framework `@storybook/react-native-web-vite` (mesma versão do `storybook`). As histórias de `@taskbot/ui-native` ficam ao lado das web. O S3-11 segue o caminho principal e não precisa de `refs`.
2. **Texto nativo = token × nível × sistema.** O `Texto` de `@taskbot/ui-native` aplica o nível da preferência e deixa a escala do sistema com o React Native (`allowFontScaling`, sem limite). Toda tela rola e nenhum texto tem altura fixa.
3. **Fonte por peso:** o app registra um nome por peso, e o componente escolhe pelo token. A versão web do componente fica num arquivo `.web.ts`.
4. **Abas nativas (`NativeTabs`)** no app, com indicador na cor `marcaSuave`, rótulo `marca`/`textoSuave` e ícones Duotone em PNG nas duas variantes (com e sem azulejo).

## Plano B

- **Storybook:** se uma versão futura quebrar o `react-native-web-vite`, voltar ao `react-vite` e documentar os nativos com capturas em MDX (o "Se for cortada" do S3-11). O spike não mostrou motivo para isso.
- **Abas:** se o iOS ou uma versão do `NativeTabs` não aceitar a pílula ou os ícones coloridos, usar as abas JS do Expo Router (`expo-router/ui`, como o `app-tabs.web.tsx` atual) com uma barra própria. O spike testou só o Android. O iOS precisa de uma conferência no S2-03.

## Consequências para as próximas tasks

- **S1-10:**
  - criar `packages/ui-native` com `Texto`, `Botao`, o provedor de preferências e `useTokens()`, no formato do spike;
  - trazer `fontes.ts` e `fontes.web.ts`;
  - carregar as famílias com um nome por peso (Baloo 2, Nunito, Space Grotesk, Outfit, Inter, Atkinson Hyperlegible e OpenDyslexic em OTF atual).
- **S1-10 e S3-10:** guardar as preferências fora da memória, porque trocar a fonte do sistema recarrega o app.
- **S2-03:** exportar do Figma os ícones das abas (Meu dia, Oficina, Loja; Painel, Fila, Alertas) sem fundo, nas variantes com e sem azulejo e por modo. Conferir a barra no iOS.
- **S3-11:** histórias nativas no Storybook principal. Página "Web × Nativo" possível no mesmo build.
- **Figma:** os componentes de ícone deveriam exportar com fundo transparente.
