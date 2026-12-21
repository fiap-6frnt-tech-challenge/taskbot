// Histórico, quem fez o quê (S3-06).
// Rotas e outros módulos importam só deste index.ts, nunca dos arquivos internos.
export { Historico } from "./historico";
export { carregarPagina } from "./consulta";
export { linhasDoHistorico, type LinhaDoHistorico } from "./atividade";
export { lerFiltros } from "./textos";
