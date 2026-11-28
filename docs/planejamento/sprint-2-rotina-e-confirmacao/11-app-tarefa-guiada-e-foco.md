# S2-11 — App: tarefa guiada, temporizador, foco e ajuda

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/tarefa-guiada` |
| **Depende de** | S1-05, S2-10 |
| **Desbloqueia** | S3-10, S4-02 |

## Contexto

O briefing pede tarefa guiada com etapas e temporizador visual, modo foco sem distrações e sem avisos do app, e "Preciso de ajuda" sem punição (p. 8 e 9). A visão geral cita as telas "Um passo de cada vez" e "Em andamento".

## Implementação

1. **Tarefa:** barra de etapas, um passo por vez, "Próximo passo" e "Terminei"; progresso salvo no servidor (pausada ao sair do app, retoma de onde parou).
2. **Temporizador:** anel que esvazia de forma contínua, sem contagem piscando; leitor de tela anuncia só no início, na metade e no fim; ao terminar, sino suave e "o tempo acabou, termine no seu ritmo".
3. **Modo foco:** tela limpa com o passo atual e o tempo restante, "notificações pausadas"; os avisos do app ficam numa fila e aparecem ao sair do foco.
4. **Preciso de ajuda:** em toda tarefa; confirma com mascote "Pediu ajuda" e "Avisamos seu responsável. Pedir ajuda também vale!"; a tarefa continua.
5. **Envio:** carimbo "Enviado" (aguardando) ou "Concluído" (automática), brilho no ✓ do peito e bipe se o som estiver ligado.

## Validação

- [ ] Cenário "Execução" do briefing: tarefa guiada no mobile, foco e pedido de ajuda
- [ ] Fechar o app no meio e abrir de novo retoma a mesma etapa
- [ ] Com baixo estímulo, nada se move e nenhum som toca
