# S2-09 — Componentes de rotina (web e nativo)

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Quando** | Adiantada para o fim do Sprint 1, depois do S1-10 |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/componentes-de-rotina` |
| **Depende de** | S1-08, S1-10 |
| **Desbloqueia** | S2-05, S2-06, S2-10, S2-11, S3-09 |

## Contexto

Painel, fila e Meu dia dependem dos componentes de rotina do Figma ("Cartão de tarefa" e "Listas e indicadores").

## Implementação

Em `@taskbot/ui` e `@taskbot/ui-native`, com histórias:

1. **Cartão de tarefa:** A fazer, Em andamento, Pediu ajuda, Aguardando e Aprovado × Ateliê e Laboratório; versão grande para o modo simples.
2. **Item da linha do tempo** (A fazer, Feito, Aguardando) e **Linha de missão (Laboratório)** (Iniciar, Concluída, Enviada).
3. **Linha de tarefa (pais)** (Confirmar, Adiar, Feito), **Linha de aprovação** e **Cartão de estatística**.
4. **Botão de ajuda** (flutuante), **Contador de peças** e **ícones Duotone** em SVG (exportados do Figma, com `aria-hidden` e rótulo no componente pai).
5. Ordem dos componentes: cartão de tarefa e linha de aprovação primeiro; o resto até o gate do Sprint 1 (D14).

## Validação

- [ ] Cada estado identificável sem cor (símbolo e texto)
- [ ] Mesmas props na web e no nativo (tipos compartilhados)
- [ ] axe sem violações sérias nas histórias web
