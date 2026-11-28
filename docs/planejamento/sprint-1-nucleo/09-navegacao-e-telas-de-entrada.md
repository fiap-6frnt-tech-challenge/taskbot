# S1-09 — Navegação, layouts e telas de entrada

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/navegacao-web` |
| **Depende de** | S1-07, S1-08 |
| **Desbloqueia** | S2-05 a S2-08 |

## Contexto

O layout `(pais)` é uma lista de 2 links. O Figma define barra lateral (desktop), barra compacta (tablet) e cabeçalho com abas inferiores (web mobile), além do item de menu com contador.

## Implementação

1. Componentes **Barra lateral**, **Barra lateral compacta**, **Item de menu** (padrão, ativo, com contador), **Barra de abas inferior** e **Cabeçalho mobile** em `@taskbot/ui`, com histórias.
2. Layout `(pais)` responsivo: ≥ 1024 px barra de 16 rem; 640–1023 px barra compacta; < 640 px cabeçalho + abas. Itens: Painel, Fila (contador), Tarefas, Família, Agenda, Recompensas, Trocas, Alertas, Preferências.
3. Telas de entrada com os componentes: Entrar, Criar conta, Criar família e Aceitar convite (rota com o código).
4. Fundo de protoboard na área dos pais (some em alto contraste e baixo estímulo).
5. Link "Pular para o conteúdo", `aria-current` no item ativo, títulos de página únicos.

## Validação

- [ ] Navegação completa só com teclado, com foco visível, nos 3 tamanhos de tela
- [ ] Zoom de 200% e nível A+++ sem perder conteúdo nem função
- [ ] Lighthouse Acessibilidade ≥ 95 nas telas de entrada
