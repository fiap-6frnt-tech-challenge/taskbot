# S1-08 — Componentes web base (`@taskbot/ui`)

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 2.5 dias |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/ui-base` |
| **Depende de** | S0-02 |
| **Desbloqueia** | S1-09, S2-05 a S2-09, S3-07 |

## Contexto

As telas da web usam classes soltas (`.botao`, `.cartao`) em `globals.css`. O briefing avalia componentes reutilizáveis com estados de interação (p. 27), e o Figma define as variantes.

## Implementação

1. Pacote `packages/ui` (`@taskbot/ui`): React + CSS Modules só com variáveis dos tokens; adicionar ao `transpilePackages` da web e ao Storybook.
2. Componentes com as propriedades do Figma:
   - **Botão:** Estilo (Primário, Suave, Fantasma, Neutro) × Tamanho (Mini, Padrão, Grande) × modo; estados foco, desabilitado e carregando; área de toque de 48 px no Mini.
   - **Selo de status** (com símbolo e texto), **Etiqueta de habilidade**, **Carimbo**, **Barra de etapas**, **Alternador segmentado** (2 a 4 opções, como grupo de rádio), **Controle deslizante**.
   - **Fora do Figma:** campo de texto, seleção, caixa de seleção, diálogo, aviso (toast com `aria-live`), estado vazio e carregando.
3. Uma história por componente com todas as variantes e estados; `tags: ["autodocs"]`.

## Validação

- [ ] axe sem violações sérias em todas as histórias, nos 3 modos e com alto contraste
- [ ] Tudo funciona só com teclado (Tab, Enter, Espaço, setas no alternador)
- [ ] Nenhuma cor ou medida fixa no CSS: só tokens

## Cuidados

- O Figma não tem estados de interação: siga a regra de "Foco e toque" e documente na história.
