# S1-08 — Componentes web base (`@taskbot/ui`)

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Quando** | Adiantada para o Sprint 0 (D1–D4) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 2.5 dias |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/ui-base` |
| **Depende de** | — (o Storybook já existe) |
| **Desbloqueia** | S1-09, S2-05 a S2-09, S3-07 |

## Contexto

As telas da web usam classes soltas (`.botao`, `.cartao`) em `globals.css`. O briefing avalia componentes reutilizáveis com estados de interação (p. 27), e o Figma define as variantes.

## Implementação

1. Pacote `packages/ui` (`@taskbot/ui`): React + CSS Modules só com variáveis dos tokens; adicionar ao `transpilePackages` da web e ao Storybook.
2. Componentes com as propriedades do Figma:
   - **Botão:** Estilo (Primário, Suave, Fantasma, Neutro) × Tamanho (Mini, Padrão, Grande) × modo; estados foco, desabilitado e carregando; área de toque de 48 px no Mini.
   - **Selo de status** (com símbolo e texto), **Etiqueta de habilidade**, **Carimbo**, **Barra de etapas**, **Alternador segmentado** (2 a 4 opções, como grupo de rádio), **Controle deslizante**.
   - **Formulários e feedback** (página do Figma):
     - campo de texto, seleção, área de texto, caixa de seleção e opção;
     - diálogo (confirmação, pedir ajuda, celebração e manual desbloqueado);
     - aviso (toast com `role="status"`, que some em 5 s; o de erro fica até ser fechado);
     - estado da tela (vazio por modo, sem itens, erro ao carregar e sem conexão);
     - carregando (esqueleto e indicador).
   - O campo de PIN com teclado numérico só entra na web com o [S3-08](../sprint-3-gamificacao-e-preferencias/08-web-area-da-crianca.md).
3. Uma história por componente com todas as variantes e estados; `tags: ["autodocs"]`.

## Validação

- [ ] axe sem violações sérias em todas as histórias, nos 3 modos e com alto contraste
- [ ] Tudo funciona só com teclado (Tab, Enter, Espaço, setas no alternador)
- [ ] Nenhuma cor ou medida fixa no CSS: só tokens

## Cuidados

- Os estados estão na página "Formulários e feedback", com as regras escritas ao lado de cada componente. Exemplos:
  - o rótulo fica sempre visível, nunca só o placeholder;
  - o erro aparece com ícone e texto, não só com cor;
  - campo desabilitado fica com 60% de opacidade e botão desabilitado com 45%, com o motivo por perto.
