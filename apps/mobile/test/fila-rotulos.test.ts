import { describe, expect, it } from 'vitest';

import { botaoDeDesfazer, botoesDaAprovacao } from '../src/modules/fila/rotulos';

const nome = 'Arrumar a mochila · Lia';

describe('rótulos dos botões da fila', () => {
  it('o nome lido pelo TalkBack começa pelo texto visível, parado ou ocupado', () => {
    const botoes = [
      ...[undefined, 'aprovando', 'revisando'].flatMap((acao) => Object.values(botoesDaAprovacao(acao as 'aprovando' | 'revisando' | undefined, 'Sozinho', nome))),
      botaoDeDesfazer(false, nome),
      botaoDeDesfazer(true, nome),
    ];
    for (const { texto, rotulo } of botoes) {
      expect(rotulo.startsWith(texto)).toBe(true);
      expect(rotulo.endsWith(nome)).toBe(true);
    }
  });

  it('enquanto aprova, o rótulo diz que está aprovando', () => {
    expect(botoesDaAprovacao('aprovando', 'Sozinho', nome).aprovar.rotulo).toBe(`Aprovando…: ${nome}`);
    expect(botoesDaAprovacao(undefined, 'Com ajuda', nome).aprovar.rotulo).toBe(`Aprovar como Com ajuda: ${nome}`);
  });
});
