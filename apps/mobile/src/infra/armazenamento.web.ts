/** Na web, o do navegador; na renderização do servidor, não existe. */
export const armazenamento: Storage | undefined = typeof localStorage === 'undefined' ? undefined : localStorage;
