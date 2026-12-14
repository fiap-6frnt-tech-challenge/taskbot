/** Tira o item da posição `de` e o coloca na posição `para`. */
export function mover<T>(itens: readonly T[], de: number, para: number): T[] {
  const nova = [...itens];
  nova.splice(para, 0, ...nova.splice(de, 1));
  return nova;
}

/** Onde soltar: a posição com o centro mais perto do centro do item arrastado. */
export function posicaoAoSoltar(centros: readonly number[], de: number, deslocamento: number): number {
  const solto = centros[de]! + deslocamento;
  return centros.reduce((melhor, centro, i) => (Math.abs(centro - solto) < Math.abs(centros[melhor]! - solto) ? i : melhor), de);
}
