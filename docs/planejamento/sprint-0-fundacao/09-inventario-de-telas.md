# S0-09 — Inventário de telas e navegação ✅

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Status** | ✅ feita em 28/11 (Figma completo e [docs/telas.md](../../telas.md)) |
| **Desbloqueia** | S1-08, S1-09, S2-09 |

## Contexto

O Figma tinha 5 telas: Meu dia, Missões de hoje, Painel da semana, Fila de confirmação e Preferências. Os componentes não tinham estados de foco, desabilitado, carregando nem erro. Em 28/11, o Figma ficou completo.

## O que foi feito

1. **Telas no Figma:** foram desenhadas as 18 telas que faltavam, nos 4 formatos (desktop, tablet, web mobile e app). São elas: Entrar, Criar conta, Criar família, Quem vai usar, PIN da criança, Tarefa guiada, Modo foco, Eu escolho, Oficina, Habilidades, Loja e Meus pedidos, Tarefas, Família, Agenda escolar, Recompensas, Trocas e extrato, Alertas e Histórico.
2. **Mapa de navegação** (página do Figma): o contêiner de cada plataforma, os destinos de cada área e o fluxo entre as telas.
3. **Formulários e feedback** (página do Figma):
   - componentes: campo de texto, seleção, área de texto, caixa de seleção e opção, PIN com teclado numérico, diálogo, aviso, estados da tela e carregando;
   - estados do botão (foco, desabilitado e carregando) em cada modo.
4. **Inventário:** o [docs/telas.md](../../telas.md) lista as 23 telas. Para cada uma, mostra a prioridade na web e no app, a task que implementa e os links dos 4 formatos.
5. **Diferenças com o plano:** algumas telas novas trazem regras que o plano não tinha, como foto, modo offline, convite e números da gamificação. Elas viraram propostas no [PLANO.md](../PLANO.md#o-que-o-figma-completo-acrescenta) e itens nas tasks afetadas.

## Pendências (até o gate, D5)

- [ ] Dev 2 revisa o inventário e o mapa da web; Dev 1 revisa as telas do responsável no app
- [ ] Propostas do Figma confirmadas nos ADRs ([S0-05](./05-adr-regras-de-tarefas.md), [S0-06](./06-adr-gamificacao.md) e [S0-07](./07-adr-acesso-e-consistencia.md))
- [ ] Ajustes no Figma:
  - pontos de quebra nas descrições das páginas de telas (valem os do mapa: 1200 e 768 px);
  - texto da tela de PIN: "ele vê e troca o PIN" vira "ele troca o PIN", porque o PIN fica guardado só como hash.
