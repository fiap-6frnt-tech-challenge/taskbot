import { advanceStep, approveCompletion, getMyDay, resumeTask, reviewTogether, startTask, submitTask } from '@taskbot/domain';
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo } from '@taskbot/domain/testing';
import { expect, it } from 'vitest';

import { contarTarefasDoDia } from '../src/modules/meu-dia/contagem';

it('conta as tarefas exibidas durante envio, revisão e conclusão', async () => {
  const task = tarefasDemo[0]!;
  const d = createInMemoryDeps({
    families: [familiaSouza], children: [lia], guardians: responsaveis, tasks: [task],
    now: new Date('2026-12-03T22:00:00Z'),
  });
  const input = { childId: lia.id, taskId: task.id, date: '2026-12-03' };
  const contar = async () => contarTarefasDoDia(await getMyDay(d, { childId: lia.id }));

  expect(await contar()).toBe(1);
  await startTask(d, input);
  expect(await contar()).toBe(1);
  for (let step = 0; step < task.steps.length - 1; step++) {
    await advanceStep(d, { ...input, expectedStep: step });
  }
  const enviada = await submitTask(d, input);
  expect(await contar()).toBe(1);
  await reviewTogether(d, { guardianId: responsaveis[0]!.id, completionId: enviada.id });
  expect(await contar()).toBe(1);
  await resumeTask(d, input);
  await submitTask(d, input);
  await approveCompletion(d, { guardianId: responsaveis[0]!.id, completionId: enviada.id, autonomy: 'sozinho' });
  expect(await contar()).toBe(1);
});

it('retorna zero quando não há tarefas no dia', () => {
  expect(contarTarefasDoDia({ periods: { manha: [], tarde: [], noite: [] } })).toBe(0);
});
