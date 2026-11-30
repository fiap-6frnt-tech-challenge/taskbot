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

O briefing pede tarefa guiada com etapas e temporizador visual, modo foco sem distrações e sem avisos do app, e "Preciso de ajuda" sem punição (p. 8 e 9). No Figma, são as telas "Tarefa guiada" ("Um passo de cada vez") e "Modo foco", desenhadas para o Ateliê. No Laboratório, as mesmas telas usam os tokens do modo.

As regras de etapas, interrupção, relógio e ajuda estão no [ADR-001](../../adr/0001-regras-de-tarefas.md) e nas seções [14](../../regras-de-tarefas.md#14-execução-guiada-interrupção-e-temporizador) e [15](../../regras-de-tarefas.md#15-pedido-de-ajuda) das regras de tarefas.

## Implementação

1. **Tarefa:** barra de etapas, um passo por vez, "Fiz este passo" e, na última etapa, "Terminei".
   - "Voltar ao dia", trocar de perfil ou mandar o app para segundo plano pausa a tarefa e guarda no servidor a etapa e o tempo do relógio. "Continuar" volta ao mesmo ponto.
   - Se o dia vira com a tarefa aberta na tela, a criança termina e envia normalmente.
2. **Temporizador:**
   - o relógio mostra a duração da etapa atual, se ela tem uma; se não tem, mostra os "Minutos" da tarefa; sem nenhum dos dois, não há relógio;
   - anel que esvazia de forma contínua, sem contagem piscando; leitor de tela anuncia só no início, na metade e no fim;
   - "Pausar relógio" para só o relógio, e a tarefa continua Em andamento;
   - ao terminar, toca o sino suave e aparece "O tempo acabou. Termine no seu ritmo." Estado e cor não mudam, e o relógio não conta tempo extra.
3. **Modo foco:** tela limpa com o passo atual e o tempo restante, "notificações pausadas"; os avisos do app ficam numa fila e aparecem ao sair do foco. O pedido de ajuda sai normalmente.
4. **Preciso de ajuda:** em toda tarefa aberta e no botão flutuante (fora de uma tarefa, o pedido é geral). Em andamento, a tarefa pausa e o relógio para: o cartão mostra "Pausada · pediu ajuda", o mascote "Já avisei!" e "Pedido de ajuda enviado. Pode respirar, ninguém perde nada por pedir ajuda." (no Laboratório, "Pedido de ajuda enviado ao responsável."). "Voltar à tarefa" retoma a mesma etapa.
5. **Em revisão:** o cartão do Figma mostra "Todos os passos feitos", "Seu responsável quer ver com você" e "Vamos olhar juntos? Depois é só enviar de novo.", com "Continuar". As etapas continuam marcadas, e a criança envia de novo.
6. **Envio:** carimbo "Enviado" (aguardando) ou "Concluído" (automática) e, depois da aprovação, "Aprovado"; brilho no ✓ do peito e bipe se o som estiver ligado.
7. **Sem internet (P1, 0.5 dia):** o estado "Estamos sem internet. Pode continuar a tarefa" do Figma.
   - A tarefa continua no aparelho, e o envio espera na fila de mutações do TanStack Query (com `NetInfo`) até a conexão voltar.
   - Como as RPCs são idempotentes (ADR-004), o reenvio não credita em dobro.
   - Se este item for cortado, o texto muda para "Quando a internet voltar, você continua de onde parou".

## Validação

- [ ] Cenário "Execução" do briefing: tarefa guiada no mobile, foco e pedido de ajuda
- [ ] Fechar o app no meio e abrir de novo retoma a mesma etapa
- [ ] Pedir ajuda pausa a tarefa e o relógio, e "Voltar à tarefa" retoma a mesma etapa
- [ ] O fim do relógio não muda o estado nem a cor
- [ ] Tarefa em revisão volta com as etapas marcadas e pode ser enviada de novo
- [ ] Com baixo estímulo, nada se move e nenhum som toca
- [ ] (P1) Terminar a tarefa em modo avião e reconectar envia uma vez só
