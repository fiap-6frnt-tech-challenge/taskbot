import { advanceStep, approveCompletion, getMyDay, requestHelp, reviewTogether, startTask, submitTask } from '@taskbot/domain';
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo } from '@taskbot/domain/testing';
import { describe, expect, it } from 'vitest';

import { avisosDeDecisoes, FILA_VAZIA, atualizarFila } from '../src/infra/fila-de-avisos';

describe('avisos durante o foco', () => {
  it('retém os avisos na ordem e os libera ao sair do foco', () => {
    const primeiro = { id: '1', texto: 'Primeiro', tipo: 'sucesso' as const };
    const segundo = { id: '2', texto: 'Segundo', tipo: 'informacao' as const };
    let fila = atualizarFila(FILA_VAZIA, { tipo: 'receber', avisos: [primeiro] });
    fila = atualizarFila(fila, { tipo: 'foco', ativo: true });
    fila = atualizarFila(fila, { tipo: 'receber', avisos: [segundo] });
    // Um temporizador de aviso que tenha disparado ao abrir o foco não deve descartá-lo.
    fila = atualizarFila(fila, { tipo: 'fechar', id: '1' });
    expect(fila.emFoco).toBe(true);
    expect(fila.avisos).toEqual([primeiro, segundo]);
    fila = atualizarFila(fila, { tipo: 'foco', ativo: false });
    fila = atualizarFila(fila, { tipo: 'fechar', id: '1' });
    expect(fila.avisos).toEqual([segundo]);
    fila = atualizarFila(fila, { tipo: 'fechar', id: '1' });
    expect(fila.avisos).toEqual([segundo]);
  });

  it('gera avisos para decisões novas do responsável, sem repetir o mesmo estado', async () => {
    const task = tarefasDemo[0]!;
    const d = createInMemoryDeps({
      families: [familiaSouza], children: [lia], guardians: responsaveis, tasks: [task],
      now: new Date('2026-12-03T22:00:00Z'),
    });
    const input = { childId: lia.id, taskId: task.id, date: '2026-12-03' };
    await startTask(d, input);
    for (let step = 0; step < task.steps.length - 1; step++) await advanceStep(d, { ...input, expectedStep: step });
    const enviada = await submitTask(d, input);
    const antes = await d.occurrences.listByChild(lia.id);
    await reviewTogether(d, { guardianId: responsaveis[0]!.id, completionId: enviada.id });
    const revisada = await d.occurrences.listByChild(lia.id);
    expect(avisosDeDecisoes(antes, revisada)).toEqual([
      { tipo: 'informacao', texto: `${task.title}: seu responsável quer ver com você.` },
    ]);
    expect(avisosDeDecisoes(revisada, revisada)).toEqual([]);
    // Uma leitura inicial não reavisa decisões antigas.
    expect(avisosDeDecisoes([], revisada)).toEqual([]);
    expect((await getMyDay(d, { childId: lia.id })).highlight?.occurrence?.status).toBe('em_revisao');
  });

  it('não anuncia conclusão automática como aprovação do responsável', async () => {
    const task = tarefasDemo[0]!;
    const d = createInMemoryDeps({
      families: [familiaSouza], children: [lia], guardians: responsaveis, tasks: [task],
      now: new Date('2026-12-03T22:00:00Z'),
    });
    const input = { childId: lia.id, taskId: task.id, date: '2026-12-03' };
    await startTask(d, input);
    for (let step = 0; step < task.steps.length - 1; step++) await advanceStep(d, { ...input, expectedStep: step });
    const enviada = await submitTask(d, input);
    const antes = await d.occurrences.listByChild(lia.id);
    const aprovada = await approveCompletion(d, { guardianId: responsaveis[0]!.id, completionId: enviada.id, autonomy: 'sozinho' });
    expect(avisosDeDecisoes(antes, [aprovada])).toEqual([{ tipo: 'sucesso', texto: `${task.title}: tarefa aprovada!`, som: 'bipeAprovado' }]);
    expect(avisosDeDecisoes(antes, [{ ...aprovada, approvedBy: undefined }])).toEqual([]);
  });

  it('envia o pedido de ajuda mesmo enquanto a fila está em foco', async () => {
    const task = tarefasDemo[0]!;
    const d = createInMemoryDeps({
      families: [familiaSouza], children: [lia], guardians: responsaveis, tasks: [task],
      now: new Date('2026-12-03T22:00:00Z'),
    });
    const input = { childId: lia.id, taskId: task.id, date: '2026-12-03' };
    await startTask(d, input);
    const fila = atualizarFila(FILA_VAZIA, { tipo: 'foco', ativo: true });
    const pausada = await requestHelp(d, { ...input, elapsedSeconds: 12 });

    expect(pausada).toMatchObject({ status: 'pausada', helpRequested: true, elapsedSeconds: 12 });
    expect(d.notifications.filter((n) => n.type === 'ajuda')).toHaveLength(1);
    expect(fila.avisos).toEqual([]);
  });
});
