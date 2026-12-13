import { chooseOption, startTask } from '@taskbot/domain';
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo, theo } from '@taskbot/domain/testing';
import { describe, expect, it } from 'vitest';

import { carregarTarefa } from '../src/modules/tarefa/consulta';

const date = '2026-12-03';
function deps() {
  return createInMemoryDeps({
    families: [familiaSouza], children: [lia, theo], guardians: responsaveis, tasks: tarefasDemo,
    now: new Date('2026-12-03T22:00:00Z'),
  });
}

describe('dados da tarefa guiada', () => {
  it('carrega a edição do dia e o progresso gravado da ocorrência', async () => {
    const d = deps();
    const task = tarefasDemo[0]!;
    await d.exceptions.saveIfAbsent({
      familyId: task.familyId, childId: lia.id, createdBy: responsaveis[0]!.id,
      taskId: task.id, date, kind: 'alterada',
      changes: { title: 'Mochila para a excursão', steps: [{ title: 'Guardar o lanche' }] },
    }, [task.id], task.version);
    const started = await startTask(d, { childId: lia.id, taskId: task.id, date });

    const result = await carregarTarefa(d, task.id, date, lia.id);
    expect(result.task.title).toBe('Mochila para a excursão');
    expect(result.task.steps).toEqual([{ title: 'Guardar o lanche' }]);
    expect(result.occurrence?.id).toBe(started.id);
  });

  it('mostra a opção que a criança escolheu', async () => {
    const d = deps();
    const task = tarefasDemo[2]!;
    await chooseOption(d, { childId: lia.id, taskId: task.id, date, choice: 1 });
    const result = await carregarTarefa(d, task.id, date, lia.id);
    expect(result.task.title).toBe(task.choices![1].title);
    expect(result.task.icon).toBe(task.choices![1].icon);
  });

  it('preserva a data prevista e reconhece o dia efetivo de uma tarefa adiada', async () => {
    const d = deps();
    const task = tarefasDemo[0]!;
    await d.exceptions.saveIfAbsent({
      familyId: task.familyId, childId: lia.id, createdBy: responsaveis[0]!.id,
      taskId: task.id, date: '2026-11-30', kind: 'adiada', postponedTo: date,
    }, [task.id]);
    await startTask(d, { childId: lia.id, taskId: task.id, date: '2026-11-30' });
    const result = await carregarTarefa(d, task.id, '2026-11-30', lia.id);
    expect(result.occurrence?.date).toBe('2026-11-30');
    expect(result.effectiveDate).toBe(date);
    expect(result.timezone).toBe(familiaSouza.timezone);
  });

  it('não abre tarefas de outra criança nem ocorrências canceladas', async () => {
    const d = deps();
    const task = tarefasDemo[0]!;
    await expect(carregarTarefa(d, task.id, date, theo.id)).rejects.toThrow('Tarefa indisponível');
    await d.exceptions.saveIfAbsent({
      familyId: task.familyId, childId: lia.id, createdBy: responsaveis[0]!.id,
      taskId: task.id, date, kind: 'cancelada',
    }, [task.id]);
    await expect(carregarTarefa(d, task.id, date, lia.id)).rejects.toThrow('Tarefa indisponível');
  });
});
