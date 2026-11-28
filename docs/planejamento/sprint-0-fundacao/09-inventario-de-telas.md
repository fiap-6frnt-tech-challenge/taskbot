# S0-09 — Inventário de telas e navegação

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/inventario-de-telas` |
| **Depende de** | — |
| **Desbloqueia** | S1-08, S1-09, S2-09 |

## Contexto

O Figma tem 5 telas em 4 formatos (desktop, tablet, web mobile e app): Meu dia (Ateliê), Missões de hoje (Laboratório), Painel da semana, Fila de confirmação e Preferências. O briefing pede muitas outras, e os componentes não têm estados de foco, desabilitado, carregando e erro.

## Implementação

1. `docs/telas.md` com a tabela: tela · plataforma · área · está no Figma? · componentes usados · task que implementa.
2. Telas fora do Figma, a montar com os componentes e o protótipo HTML: login e cadastro, criar família, seleção de perfil e PIN, tarefa guiada, modo foco, Eu escolho, Oficina, Loja e Meus pedidos, Tarefas (lista e formulário), Família (crianças, responsáveis e convite), Agenda, Recompensas, Trocas e extrato, Alertas, Histórico.
3. Mapa de navegação:
   - web desktop: barra lateral de 256 px; tablet: barra compacta de 88 px; web mobile: cabeçalho + abas inferiores;
   - app: abas da criança (Meu dia, Oficina, Loja) e abas do responsável (Alertas, Fila, Painel).
4. Componentes faltantes no Figma: campos de formulário, diálogo, aviso (toast), estado vazio e carregando.
5. Decidir com o time o que é P2 desenhar no Figma (só se sobrar tempo).

## Validação

- [ ] Toda tela obrigatória do briefing aparece na tabela com uma task responsável
- [ ] Mapa de navegação revisado pelo Dev 2 (web) e pelo Dev 1 (telas do responsável no app)
