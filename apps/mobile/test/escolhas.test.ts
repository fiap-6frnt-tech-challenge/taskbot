import { chooseOption, getMyDay, startTask } from '@taskbot/domain';
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo } from '@taskbot/domain/testing';
import { describe, expect, it } from 'vitest';

import { aindaEscolhe } from '../src/modules/escolhas/eu-escolho';
import { mover, posicaoAoSoltar } from '../src/modules/escolhas/ordem';

describe('ordem livre', () => {
  it('move um item para cima e para baixo sem perder nenhum', () => {
    expect(mover(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(mover(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
  });

  it('solta na posição mais próxima, mesmo além das pontas', () => {
    const centros = [50, 150, 350];
    expect(posicaoAoSoltar(centros, 0, 10)).toBe(0);
    expect(posicaoAoSoltar(centros, 0, 120)).toBe(1);
    expect(posicaoAoSoltar(centros, 0, 900)).toBe(2);
    expect(posicaoAoSoltar(centros, 2, -900)).toBe(0);
  });
});

it('a escolha pode mudar até começar', async () => {
  const task = tarefasDemo.find((t) => t.choices)!;
  const d = createInMemoryDeps({
    families: [familiaSouza], children: [lia], guardians: responsaveis, tasks: [task], now: new Date('2026-12-03T22:00:00Z'),
  });
  const input = { childId: lia.id, taskId: task.id, date: '2026-12-03' };
  const item = async () => (await getMyDay(d, { childId: lia.id })).periods.noite[0]!;

  expect(aindaEscolhe(await item())).toBe(true);
  await chooseOption(d, { ...input, choice: 1 });
  expect(aindaEscolhe(await item())).toBe(true);
  await startTask(d, input);
  expect(aindaEscolhe(await item())).toBe(false);
});
