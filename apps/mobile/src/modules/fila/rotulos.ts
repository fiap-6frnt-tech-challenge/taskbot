export interface TextoDoBotao {
  texto: string;
  rotulo: string;
}

export function botoesDaAprovacao(acao: 'aprovando' | 'revisando' | undefined, comoFoi: string, nome: string) {
  const revisar = acao === 'revisando' ? 'Devolvendo…' : 'Revisar juntos';
  const aprovar = acao === 'aprovando' ? 'Aprovando…' : 'Aprovar';
  return {
    revisar: { texto: revisar, rotulo: `${revisar}: ${nome}` },
    aprovar: { texto: aprovar, rotulo: acao === 'aprovando' ? `${aprovar}: ${nome}` : `Aprovar como ${comoFoi}: ${nome}` },
  } satisfies Record<string, TextoDoBotao>;
}

export function botaoDeDesfazer(desfazendo: boolean, nome: string): TextoDoBotao {
  return desfazendo ? { texto: 'Desfazendo…', rotulo: `Desfazendo…: ${nome}` } : { texto: 'Desfazer', rotulo: `Desfazer aprovação: ${nome}` };
}
