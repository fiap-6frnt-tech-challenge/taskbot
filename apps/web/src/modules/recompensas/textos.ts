import type { NomeIcone } from "@taskbot/ui";

/** Ícones que combinam com experiências em família. */
export const ICONES_DE_EXPERIENCIA = [
  { nome: "ingresso", rotulo: "Passeio ou cinema" },
  { nome: "frigideira", rotulo: "Cozinhar" },
  { nome: "bola", rotulo: "Jogos e esporte" },
  { nome: "violao", rotulo: "Música" },
  { nome: "livro", rotulo: "Leitura" },
  { nome: "paleta", rotulo: "Arte" },
  { nome: "planta", rotulo: "Natureza" },
  { nome: "familia", rotulo: "Em família" },
  { nome: "ferramentas", rotulo: "Montar e consertar" },
  { nome: "presente", rotulo: "Surpresa" },
  { nome: "estrela", rotulo: "Outro" },
] as const satisfies readonly { nome: NomeIcone; rotulo: string }[];

export type CampoDaExperiencia = "titulo" | "custo";
export type ErrosDaExperiencia = Partial<Record<CampoDaExperiencia, string>>;

const MENSAGENS: Record<string, [CampoDaExperiencia, string]> = {
  title: ["titulo", "Dê um nome à experiência, com até 60 caracteres."],
  cost: ["custo", "Use um número inteiro de 1 a 500 peças."],
};

export const traduzirErros = (detalhes: Record<string, unknown> | undefined): ErrosDaExperiencia =>
  Object.fromEntries(Object.keys((detalhes?.fields ?? {}) as object).flatMap((campo) => (MENSAGENS[campo] ? [MENSAGENS[campo]] : [])));

/** "Lia e Theo", "Lia, Theo e Bento". */
export function listaDeNomes(nomes: string[]) {
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}
